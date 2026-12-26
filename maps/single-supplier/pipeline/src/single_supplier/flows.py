"""One table: who sold what to whom, in thousands of dollars, by year."""

import csv
import io
import json
import zipfile
from collections.abc import Mapping
from pathlib import Path

import numpy as np
import polars as pl

from single_supplier.places import ELSEWHERE, shape_of
from single_supplier.products import PRODUCTS
from single_supplier.silent import silent

VERSION = "202601"
# Editions of the customs codes. Countries move to a new one years apart, and the file of an edition
# leaves out reports made in older ones: for 2012, the 2012 file has 17% fewer pairs of trading
# countries than the 2007 one. So use the older file wherever it has the product. Lithium-ion
# batteries got a code of their own only in 2012. The other products have the same codes in both.
EDITIONS = {product: "HS12" if product == "batteries" else "HS07" for product in PRODUCTS}
# 2024 is in the downloads but incomplete: 7% fewer pairs of countries than 2023.
YEARS = tuple(range(2012, 2024))

type Data = dict[str, object]


def read_shapes(boundaries: Path) -> frozenset[str]:
    units = json.loads(boundaries.read_text())["objects"]["units"]["geometries"]
    return frozenset(unit["properties"]["code"] for unit in units)


def read_places(archive: zipfile.ZipFile, shapes: frozenset[str]) -> dict[int, str]:
    """BACI's country numbers, each with its shape."""
    with archive.open(f"country_codes_V{VERSION}.csv") as file:
        rows = csv.DictReader(io.TextIOWrapper(file, encoding="utf-8"))
        return {int(row["country_code"]): shape_of(row["country_iso3"], shapes) for row in rows}


def read_year(archive: zipfile.ZipFile, edition: str, year: int) -> pl.DataFrame:
    """One year of the file: seller i, buyer j, code k, value v."""
    raw = archive.read(f"BACI_{edition}_Y{year}_V{VERSION}.csv")
    columns = {"i": pl.Int64, "j": pl.Int64, "k": pl.String, "v": pl.Float64}
    table = pl.read_csv(raw, columns=list(columns), schema_overrides=columns)
    return table.with_columns(t=pl.lit(year))


def only_products(table: pl.DataFrame, edition: str) -> pl.DataFrame:
    """The products that are taken from this edition."""
    codes = [
        code for name, group in PRODUCTS.items() if EDITIONS[name] == edition for code in group
    ]
    return table.filter(pl.col("k").is_in(codes))


def silent_places(table: pl.DataFrame, places: Mapping[int, str]) -> list[str]:
    """The shapes of the countries that seem not to have reported any trade that year."""
    pairs = table.group_by("i", "j").agg(pl.col("v").sum())
    numbers = sorted(set(pairs["i"]) | set(pairs["j"]))
    position = {number: index for index, number in enumerate(numbers)}
    trade = np.zeros((len(numbers), len(numbers)))
    for seller, buyer, value in pairs.iter_rows():
        trade[position[seller], position[buyer]] = value
    return sorted({places[numbers[index]] for index in silent(trade)} - {ELSEWHERE})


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


def pack(table: pl.DataFrame, unreported: Mapping[str, Mapping[int, list[str]]]) -> Data:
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
        "editions": EDITIONS,
        "silent": {
            edition: {str(year): codes for year, codes in years.items()}
            for edition, years in unreported.items()
        },
        "flows": {
            product: [
                [position[buyer], position[seller], *line]
                for (buyer, seller), line in lines.items()
                if any(line)
            ]
            for product, lines in flows.items()
        },
    }


def build(downloads: Mapping[str, Path], boundaries: Path) -> Data:
    """`downloads`: the zip file of each edition."""
    shapes = read_shapes(boundaries)
    tables: list[pl.DataFrame] = []
    unreported: dict[str, dict[int, list[str]]] = {}
    for edition in sorted(set(EDITIONS.values())):
        with zipfile.ZipFile(downloads[edition]) as archive:
            places = read_places(archive, shapes)
            rows: list[pl.DataFrame] = []
            unreported[edition] = {}
            for year in YEARS:
                table = read_year(archive, edition, year)
                unreported[edition][year] = silent_places(table, places)
                rows.append(only_products(table, edition))
        tables.append(combine(pl.concat(rows), places))
    return pack(pl.concat(tables), unreported)
