"""What each country buys from sanctioning countries and sells to Russia, by code and year."""

import csv
import io
import json
import zipfile
from collections.abc import Iterable, Mapping
from pathlib import Path

import numpy as np
import polars as pl

from sanctions_detour.goods import EU, GROUP_OF, RUSSIA, SANCTIONING
from sanctions_detour.places import ELSEWHERE, shape_of
from sanctions_detour.silent import silent

VERSION = "202601"
YEARS = tuple(range(2017, 2025))
# 2024 is in the download but some countries' reports are still missing.
PROVISIONAL = 2024
# Russia reported its trade until 2021: the first five years.
LAST_REPORTED = YEARS.index(2021) + 1
# For the comparison with other goods: not fuels, gold, arms or "not specified", and not machines,
# electronics, vehicles and instruments, since most of those are under sanctions too.
LEFT_OUT = ("27", "71", "93", "99", *map(str, range(84, 91)))

type Data = dict[str, object]


def read_shapes(boundaries: Path) -> frozenset[str]:
    units = json.loads(boundaries.read_text())["objects"]["units"]["geometries"]
    return frozenset(unit["properties"]["code"] for unit in units)


def read_places(archive: zipfile.ZipFile, shapes: frozenset[str]) -> dict[int, str]:
    """BACI's country numbers, each with its shape."""
    with archive.open(f"country_codes_V{VERSION}.csv") as file:
        rows = csv.DictReader(io.TextIOWrapper(file, encoding="utf-8"))
        return {int(row["country_code"]): shape_of(row["country_iso3"], shapes) for row in rows}


def read_year(archive: zipfile.ZipFile, year: int) -> pl.DataFrame:
    """One year of the file: seller i, buyer j, code k, value v in thousands of dollars."""
    raw = archive.read(f"BACI_HS12_Y{year}_V{VERSION}.csv")
    columns = {"i": pl.Int64, "j": pl.Int64, "k": pl.String, "v": pl.Float64}
    return pl.read_csv(raw, columns=list(columns), schema_overrides=columns)


def unreported(table: pl.DataFrame, places: Mapping[int, str]) -> list[str]:
    """Countries whose trade with Russia can't be seen, because neither of the two reported.

    Empty while Russia still reports.
    """
    pairs = table.group_by("i", "j").agg(pl.col("v").sum())
    numbers = sorted(set(pairs["i"]) | set(pairs["j"]))
    position = {number: index for index, number in enumerate(numbers)}
    trade = np.zeros((len(numbers), len(numbers)))
    for seller, buyer, value in pairs.iter_rows():
        trade[position[seller], position[buyer]] = value
    quiet = {places[numbers[index]] for index in silent(trade)} - {ELSEWHERE}
    return sorted(quiet - {RUSSIA}) if RUSSIA in quiet else []


def with_russia(table: pl.DataFrame, places: Mapping[int, str]) -> dict[str, float]:
    """All trade of each country with Russia, both ways."""
    russia = [number for number, place in places.items() if place == RUSSIA]
    pairs = table.filter(pl.col("i").is_in(russia) | pl.col("j").is_in(russia))
    totals: dict[str, float] = {}
    for seller, buyer, value in pairs.select("i", "j", "v").iter_rows():
        place = places[buyer if seller in russia else seller]
        totals[place] = totals.get(place, 0.0) + value
    return totals


def vanished(before: Iterable[Mapping[str, float]], now: Mapping[str, float]) -> set[str]:
    """Countries that traded with Russia in every earlier year and suddenly have no trade at all.

    That is a missing report, not a stop: Belarus in 2022, which the rule in silent.py misses.
    """
    years = list(before)
    always = set(years[0]).intersection(*years[1:]) if years else set()
    return always - set(now) - {ELSEWHERE}


def flows(table: pl.DataFrame, places: Mapping[int, str], year: int) -> pl.DataFrame:
    """Kinds of flow: `bought` from sanctioning countries, `sold` to Russia, and `other`, what a
    country buys from sanctioning countries outside the list. Columns: kind, place, partner, code,
    year, value. The partner is one of the blocs below, and only for `bought`."""
    named = table.select(
        seller=pl.col("i").replace_strict(places, return_dtype=pl.String),
        buyer=pl.col("j").replace_strict(places, return_dtype=pl.String),
        code=pl.col("k"),
        value=pl.col("v"),
    )
    listed = pl.col("code").is_in(list(GROUP_OF))
    western = pl.col("seller").is_in(SANCTIONING)
    outside = ~pl.col("buyer").is_in([*SANCTIONING, RUSSIA, ELSEWHERE])
    usual = ~pl.col("code").str.slice(0, 2).is_in(LEFT_OUT)
    kinds = {
        "bought": (listed & western & outside, "buyer", pl.col("seller")),
        "other": (~listed & usual & western & outside, "buyer", pl.lit("")),
        "sold": (listed & (pl.col("buyer") == RUSSIA), "seller", pl.lit("")),
    }
    parts = [
        named.filter(which)
        .select(
            kind=pl.lit(kind),
            place=pl.col(place),
            partner=partner.map_elements(bloc, return_dtype=pl.String),
            code=pl.lit("") if kind == "other" else pl.col("code"),
            value=pl.col("value"),
        )
        .group_by("kind", "place", "partner", "code")
        .agg(pl.col("value").sum())
        for kind, (which, place, partner) in kinds.items()
    ]
    return pl.concat(parts).with_columns(year=pl.lit(year))


# Sellers worth a line of their own on the map. The rest are "OTH".
SELLERS = ("EUU", "USA", "JPN", "KOR", "TWN", "GBR", "CHE", "OTH")


def bloc(country: str) -> str:
    if country in EU:
        return "EUU"
    return country if country in SELLERS or country == "" else "OTH"


def lines(rows: Iterable[tuple[str, int, int, float]]) -> dict[str, list[list[int]]]:
    """(place, key, year, value) as {place: [[key, one value per year]]}, without empty lines."""
    found: dict[tuple[str, int], list[float]] = {}
    for place, key, year, value in rows:
        found.setdefault((place, key), [0.0] * len(YEARS))[YEARS.index(year)] += value
    packed: dict[str, list[list[int]]] = {}
    for (place, key), values in sorted(found.items()):
        whole = [round(value) for value in values]
        if any(whole):
            packed.setdefault(place, []).append([key, *whole])
    return packed


def pack(table: pl.DataFrame, unseen: Mapping[int, list[str]]) -> Data:
    codes = sorted(GROUP_OF)
    groups = list(dict.fromkeys(GROUP_OF.values()))

    def of(kind: str) -> list[tuple[str, str, str, int, float]]:
        chosen = table.filter((pl.col("kind") == kind) & (pl.col("place") != ELSEWHERE))
        return chosen.select("place", "partner", "code", "year", "value").rows()

    return {
        "source": f"CEPII, BACI, version {VERSION}, HS 2012",
        "years": list(YEARS),
        "provisional": PROVISIONAL,
        "sanctioning": list(SANCTIONING),
        "codes": [[code, groups.index(GROUP_OF[code])] for code in codes],
        "groups": groups,
        "sellers": list(SELLERS),
        "unseen": {str(year): places for year, places in unseen.items()},
        "bought": lines((p, codes.index(c), y, v) for p, _, c, y, v in of("bought")),
        "sold": lines((p, codes.index(c), y, v) for p, _, c, y, v in of("sold")),
        "from": lines(
            (p, groups.index(GROUP_OF[c]) * len(SELLERS) + SELLERS.index(s), y, v)
            for p, s, c, y, v in of("bought")
        ),
        "other": {
            place: rows[0][1:]
            for place, rows in lines((p, 0, y, v) for p, _, _, y, v in of("other")).items()
        },
    }


def build(download: Path, boundaries: Path) -> Data:
    with zipfile.ZipFile(download) as archive:
        places = read_places(archive, read_shapes(boundaries))
        rows: list[pl.DataFrame] = []
        unseen: dict[int, list[str]] = {}
        partners: list[dict[str, float]] = []
        for year in YEARS:
            table = read_year(archive, year)
            partners.append(with_russia(table, places))
            quiet = unreported(table, places)
            gone = vanished(partners[:LAST_REPORTED], partners[-1]) if quiet else set()
            unseen[year] = sorted({*quiet, *gone})
            rows.append(flows(table, places, year))
    return pack(pl.concat(rows), unseen)
