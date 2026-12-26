"""From pairs of countries to the two files the page loads.

model.json: the years, the countries, and each year's fitted model.
trade.bin:  actual trade, compressed (gzip). For each of the two goods settings, exporter,
            importer and year, two bytes: 0 for no trade, `UNKNOWN` where neither country
            reported, otherwise the logarithm of the value in `STEPS` steps between
            $10,000 and $1 trillion. One step is 0.5%.

The page works out expected trade itself, from the model and the distances.
"""

import gzip
import json
from pathlib import Path
from typing import Any

import duckdb
import numpy as np
from numpy.typing import NDArray

from tradedistance.gravity import Matrix, fit
from tradedistance.silent import unreported
from tradedistance.sources import DATA, RAW, YEARS

SMALLEST_COUNTRY = 2e6  # thousands of dollars: $2 billion of exports and imports together
LOWEST, HIGHEST = 10.0, 1e9  # thousands of dollars
STEPS = 4000
UNKNOWN = 65535
GOODS = ("all", "no_fuel")


def encode(value: Matrix) -> NDArray[np.uint16]:
    if value.max() > HIGHEST:
        raise ValueError("a flow is above the highest value the file can hold")
    position = np.log(np.maximum(value, LOWEST) / LOWEST) / np.log(HIGHEST / LOWEST)
    code = 1 + np.rint(position * (STEPS - 1))
    return np.asarray(np.where(value < LOWEST, 0, code), dtype=np.uint16)


def decode(code: NDArray[np.uint16]) -> Matrix:
    value = LOWEST * (HIGHEST / LOWEST) ** ((code.astype(np.float64) - 1) / (STEPS - 1))
    return np.where(code == 0, 0.0, value)


def missing(trade: Matrix, distance: Matrix) -> NDArray[np.bool_]:
    """One year's pairs with no figure, because neither country reported."""
    included = large(trade)
    some = np.ix_(included, included)
    marked = np.zeros(trade.shape, dtype=bool)
    marked[some] = unreported(trade[some], fit(trade[some], distance[some]).expected)
    return marked


def large(trade: Matrix) -> NDArray[np.bool_]:
    """The countries that trade enough that year to be included."""
    return np.asarray(trade.sum(axis=0) + trade.sum(axis=1) > SMALLEST_COUNTRY)


def read(raw: Path) -> tuple[list[str], dict[str, Matrix], Matrix]:
    """Countries, trade by goods setting [exporter, importer, year] in thousands, and km."""
    database = duckdb.connect()
    database.execute(f"create view distance as from '{raw / 'distance.parquet'}'")
    database.execute(f"create view pairs as from '{raw / 'pairs.parquet'}'")
    countries: list[str] = [
        row[0]
        for row in database.execute(
            """
            select c from (
                select year, o c, total from pairs union all select year, d, total from pairs)
            where c in (select o from distance)
            group by c, year having sum(total) > ? order by c
            """,
            [SMALLEST_COUNTRY],
        ).fetchall()
    ]
    countries = sorted(set(countries))
    place = {country: index for index, country in enumerate(countries)}
    shape = (len(countries), len(countries), len(YEARS))
    trade = {goods: np.zeros(shape) for goods in GOODS}
    for year, o, d, total, fuel in database.execute("from pairs").fetchall():
        if o in place and d in place:
            trade["all"][place[o], place[d], year - YEARS[0]] += total
            trade["no_fuel"][place[o], place[d], year - YEARS[0]] += max(0.0, total - fuel)
    distance = np.zeros(shape[:2])
    for o, d, km in database.execute("from distance").fetchall():
        if o in place and d in place:
            distance[place[o], place[d]] = km
    return countries, trade, distance


def effects(included: NDArray[np.bool_], values: Matrix) -> list[float | None]:
    """One number per country: null when it is left out that year or has no such trade."""
    full = np.full(len(included), np.nan)
    full[included] = np.where(np.isfinite(values), values, np.nan)
    return [None if np.isnan(value) else round(float(value), 4) for value in full]


def build(raw: Path = RAW, out: Path = DATA) -> None:
    countries, trade, distance = read(raw)
    model: dict[str, Any] = {
        "years": list(YEARS),
        "countries": countries,
        "encoding": {"lowest": LOWEST, "highest": HIGHEST, "steps": STEPS, "unknown": UNKNOWN},
        # Distance is the same both ways: only the pairs below the diagonal.
        "km": [int(distance[o, d]) for o in range(len(countries)) for d in range(o)],
        # The countries whose figures come only from their partners, by year.
        "silent": [],
        "goods": {},
    }
    unknown = np.stack(
        [missing(trade["all"][:, :, year], distance) for year in range(len(YEARS))], axis=2
    )
    model["silent"] = [np.nonzero(year.any(axis=0))[0].tolist() for year in unknown.T]
    for goods in GOODS:
        fitted = []
        for index, year in enumerate(YEARS):
            that_year = trade[goods][:, :, index]
            included = large(that_year)
            some = np.ix_(included, included)
            gravity = fit(that_year[some], distance[some], unknown[:, :, index][some])
            print(f"{year} {goods}: {included.sum()} countries, beta {gravity.beta:.3f}")
            fitted.append(
                {
                    "beta": round(gravity.beta, 5),
                    "exporter": effects(included, gravity.exporter),
                    "importer": effects(included, gravity.importer),
                }
            )
        model["goods"][goods] = fitted
    out.mkdir(parents=True, exist_ok=True)
    (out / "model.json").write_text(json.dumps(model, separators=(",", ":")) + "\n")
    codes = np.stack([np.where(unknown, UNKNOWN, encode(trade[goods])) for goods in GOODS])
    codes = codes.astype("<u2")
    # The high and the low bytes apart: they compress better.
    split = np.frombuffer(codes.tobytes(), dtype=np.uint8).reshape(-1, 2).T.tobytes()
    (out / "trade.bin").write_bytes(gzip.compress(split, compresslevel=9, mtime=0))
