"""Writes what the page loads: data/exports.json and the outlines.

uv run python -m province_exports.export
"""

import csv
import json
from pathlib import Path

from province_exports.download import DATA, RAW, YEARS
from province_exports.figures import by_product, main_buyers
from province_exports.places import districts, province_codes, province_table, write_outlines

UNIT = 1000  # euros
PRODUCT = ("code", "family", "en", "it", "official_en", "official_it")


def products() -> list[dict[str, str]]:
    with (Path(__file__).parent / "products.csv").open(newline="") as file:
        return list(csv.DictReader(file))


def main() -> None:
    DATA.mkdir(exist_ok=True)
    listed = products()
    groups = [row["code"] for row in listed]
    codes = province_codes(province_table())
    order = sorted(codes.values())
    years = []
    countries: list[str] = []
    for year in YEARS:
        table, italy = by_product(
            json.loads((RAW / f"products-{year}.json").read_text()), year, codes, groups
        )
        buyers = main_buyers(json.loads((RAW / f"buyers-{year}.json").read_text()), year, codes)
        to: list[list[int]] = []
        for code in order:
            row: list[int] = []
            for country, value in buyers.get(code, []):
                if country not in countries:
                    countries.append(country)
                row += [countries.index(country), round(value / UNIT)]
            to.append(row)
        years.append(
            {
                "year": year,
                "italy": [round(value / UNIT) for value in italy],
                # A province that did not exist yet has an empty list.
                "provinces": [[round(value / UNIT) for value in table.get(code, [])] for code in order],
                "buyers": to,
            }
        )
        print(year, len(table), "provinces", round(sum(italy) / 1e9, 1), "billion", flush=True)
    found = districts()
    page = {
        "products": [[row[key] for key in PRODUCT] for row in listed],
        "provinces": order,
        "countries": countries,
        "districts": found,
        "years": years,
    }
    (DATA / "exports.json").write_text(json.dumps(page, ensure_ascii=False, separators=(",", ":")) + "\n")
    write_outlines(found)


if __name__ == "__main__":
    main()
