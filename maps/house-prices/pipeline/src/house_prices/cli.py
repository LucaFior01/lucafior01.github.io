"""Command line: `house-prices VALORI.csv INCOMES.csv towns.json`."""

import argparse
import json
from pathlib import Path

from house_prices.mef import incomes
from house_prices.omi import half_year, read_rows, zones
from house_prices.robustness import compare
from house_prices.towns import Matched, match


def to_json(matched: Matched, prices: str, income_year: int) -> str:
    """The page's data, one town a row, rounded. Only our own averages go in, never OMI's rows."""
    columns = ["istat", "province", "taxpayers", "income", "price", "cheapest", "dearest", "rent"]
    rows = [
        [
            t.istat,
            t.province,
            t.taxpayers,
            round(t.income),
            round(t.price),
            round(t.cheapest),
            round(t.dearest),
            None if t.rent is None else round(t.rent, 1),
        ]
        for t in matched.towns
    ]
    data = {"prices": prices, "incomes": income_year, "columns": columns, "rows": rows}
    return json.dumps(data, separators=(",", ":"))


def main() -> None:
    """Read both files, write the page's data, and report what did not match."""
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("prices", type=Path)
    parser.add_argument("incomes", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args()

    with args.prices.open(encoding="cp1252", newline="") as file:
        caption = file.readline()
        found = zones(read_rows([caption, *file]))
    with args.incomes.open(encoding="utf-8-sig", errors="replace", newline="") as file:
        earned = incomes(file)
    matched = match(found, earned)
    args.output.write_text(to_json(matched, half_year(caption), earned[0].year), encoding="utf-8")

    print(f"{len(matched.towns)} towns written to {args.output}")
    print(f"{len(matched.without_price)} with no price:", ", ".join(matched.without_price))
    print(f"{len(matched.without_income)} with no income:", ", ".join(matched.without_income))
    for label, rank in compare(found, earned).items():
        print(f"Same ranking as the map under '{label}': {rank:.3f}")
