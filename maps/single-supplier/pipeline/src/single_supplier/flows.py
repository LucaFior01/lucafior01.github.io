"""One table: who sold what to whom, in thousands of dollars, by year."""

import csv
import io
import json
import zipfile
from collections.abc import Mapping
from pathlib import Path

import polars as pl

from single_supplier.places import shape_of
from single_supplier.products import PRODUCTS

VERSION = "202601"
# 2024 is in the download but incomplete: 7% fewer pairs of countries than 2023.
YEARS = tuple(range(2017, 2024))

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
    """The rows of the nine products, as they are in the file."""
    wanted = [code for codes in PRODUCTS.values() for code in codes]
    raw = archive.read(f"BACI_HS17_Y{year}_V{VERSION}.csv")
    columns = {"i": pl.Int64, "j": pl.Int64, "k": pl.String, "v": pl.Float64}
    table = pl.read_csv(raw, columns=list(columns), schema_overrides=columns)
    return table.filter(pl.col("k").is_in(wanted)).with_columns(t=pl.lit(year))


def combine(rows: pl.DataFrame, places: Mapping[int, str]) -> pl.DataFrame:
    """Add up codes into products and countries into shapes: product, buyer, seller, year, value."""
    product_of = {code: product for product, codes in PRODUCTS.items() for code in codes}
    return (
        rows.select(
            product=pl.col("k").replace_strict(product_of),
            buyer=pl.col("j").replace_strict(places, return_dtype=pl.String),
            seller=pl.col("i").replace_strict(places, return_dtype=pl.String),
            year=pl.col("t"),
            value=pl.col("v"),
        )
        .filter(pl.col("buyer") != pl.col("seller"))
        .group_by("product", "buyer", "seller", "year")
        .agg(pl.col("value").sum())
        .sort("product", "buyer", "seller", "year")
    )


def pack(table: pl.DataFrame) -> Data:
    """What the page loads. A flow is [buyer, seller, one value per year], countries by position."""
    countries = sorted(set(table["buyer"]) | set(table["seller"]))
    position = {code: index for index, code in enumerate(countries)}
    flows: dict[str, dict[tuple[str, str], list[int]]] = {product: {} for product in PRODUCTS}
    for product, buyer, seller, year, value in table.iter_rows():
        line = flows[product].setdefault((buyer, seller), [0] * len(YEARS))
        line[YEARS.index(year)] = round(value)
    return {
        "source": f"CEPII, BACI, version {VERSION}",
        "years": list(YEARS),
        "countries": countries,
        "flows": {
            product: [
                [position[buyer], position[seller], *line]
                for (buyer, seller), line in lines.items()
                if any(line)
            ]
            for product, lines in flows.items()
        },
    }


def build(download: Path, boundaries: Path) -> Data:
    with zipfile.ZipFile(download) as archive:
        places = read_places(archive, read_shapes(boundaries))
        rows = pl.concat(read_year(archive, year) for year in YEARS)
    return pack(combine(rows, places))
