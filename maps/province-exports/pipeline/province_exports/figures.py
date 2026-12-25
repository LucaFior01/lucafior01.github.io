"""Turns ISTAT's answers into one table per year: provinces by products, and provinces by buyers."""

import unicodedata
from collections.abc import Iterator, Mapping
from contextlib import suppress
from dataclasses import dataclass
from typing import Any

ITALY = "ITTOT"
EVERYTHING = "ALL"
WORLD = "WORLD"
NOWHERE = ("ITNI12", "ITNI13")  # exports that ISTAT assigns to no single province

# Sardinia had four more provinces from 2006 to 2017. Their figures go back to
# the province they came from, so that a place means the same from 1995 to 2017.
FORMER = {
    "Olbia-Tempio": "Sassari",
    "Ogliastra": "Nuoro",
    "Medio Campidano": "Cagliari",
    "Carbonia-Iglesias": "Cagliari",
}
# Where ISTAT's code for a country is not today's usual one (ISO).
COUNTRY = {"XS": "RS", "EL": "GR", "XJ": "MK", "BU": "MM", "ZR": "CD"}
# Not countries: supplies for ships and planes, and destinations that are unknown.
NO_COUNTRY = ("QR", "QS", "QV", "QW")
# Until 2005 the European Union is listed among its own members.
GROUPS = ("EU",)


@dataclass(frozen=True)
class Cell:
    area: str
    product: str
    buyer: str
    year: str
    value: float


def cells(answer: Mapping[str, Any]) -> Iterator[Cell]:
    """Unfolds JSON-stat, which numbers the cells of the whole table from first to last."""
    names, sizes = answer["id"], answer["size"]
    keys = [answer["dimension"][name]["category"]["index"] for name in names]
    if any(len(key) != size for key, size in zip(keys, sizes, strict=True)):
        raise ValueError("The answer's keys do not match its size")
    where = [names.index(n) for n in ("REF_AREA", "CPA_ATECO2007_COE", "PARTNER_COUNTRY", "TIME_PERIOD")]
    for number, value in answer["value"].items():
        rest, place = int(number), [""] * len(names)
        for axis in range(len(names) - 1, -1, -1):
            rest, step = divmod(rest, sizes[axis])
            place[axis] = keys[axis][step]
        if value is not None:
            area, product, buyer, year = (place[axis] for axis in where)
            yield Cell(area, product, buyer, year, float(value))


def area_names(answer: Mapping[str, Any]) -> dict[str, str]:
    labels: dict[str, str] = answer["dimension"]["REF_AREA"]["category"]["label"]
    return labels


def is_province(area: str) -> bool:
    """ITC11 is a province, ITC1 a region, ITTOT and ITNI12 neither."""
    return len(area) == 5 and area != ITALY and not area.startswith("ITNI")


def province_of(area: str, names: Mapping[str, str], codes: Mapping[str, str]) -> str:
    """ISTAT's three-digit code of the 2022 province that a figure belongs to."""
    name = names[area]
    with suppress(UnicodeError):
        name = name.encode("latin-1").decode("utf-8")  # the service garbles some accents
    return codes[plain(FORMER.get(name, name))]


def plain(name: str) -> str:
    """The two sources write some names differently: "Bolzano / Bozen", "Reggio di Calabria"."""
    first = name.split("/")[0].lower().replace("reggio di calabria", "reggio calabria")
    first = unicodedata.normalize("NFD", first)  # an accent becomes a character of its own, dropped below
    return "".join(letter for letter in first if letter.isalpha()).replace("valledaosta", "aosta")


def by_product(
    answer: Mapping[str, Any], year: int, codes: Mapping[str, str], products: list[str]
) -> tuple[dict[str, list[float]], list[float]]:
    """Exports of every province by product, in euros, and Italy's."""
    names = area_names(answer)
    column = {product: k for k, product in enumerate(products)}
    provinces: dict[str, list[float]] = {}
    totals: dict[str, float] = {}
    italy, all_italy, nowhere = [0.0] * len(products), 0.0, 0.0
    for cell in cells(answer):
        if cell.year != str(year) or cell.buyer != WORLD:
            continue
        if cell.product == EVERYTHING:
            if is_province(cell.area):
                code = province_of(cell.area, names, codes)
                totals[code] = totals.get(code, 0) + cell.value
            elif cell.area == ITALY:
                all_italy = cell.value
            elif cell.area in NOWHERE:
                nowhere += cell.value
        elif len(cell.product) == 5:  # CF212: a group of products, the finest level that provinces have
            if cell.product not in column:
                raise ValueError(f"{cell.product} is not in products.csv")
            if is_province(cell.area):
                row = provinces.setdefault(province_of(cell.area, names, codes), [0.0] * len(products))
                row[column[cell.product]] += cell.value
            elif cell.area == ITALY:
                italy[column[cell.product]] = cell.value
    check(provinces, totals, italy, all_italy, nowhere, year)
    return provinces, italy


def same(a: float, b: float) -> bool:
    return abs(a - b) <= 1e-6 * max(abs(a), abs(b), 1)


def check(
    provinces: Mapping[str, list[float]],
    totals: Mapping[str, float],
    italy: list[float],
    all_italy: float,
    nowhere: float,
    year: int,
) -> None:
    """Products add up to each total, and provinces to Italy, or the figures are not used."""
    for code, total in totals.items():
        if total > 0 and not same(sum(provinces[code]), total):
            raise ValueError(f"{year}, province {code}: the products do not add up")
    if not same(sum(italy), all_italy):
        raise ValueError(f"{year}: Italy's products do not add up")
    if not same(sum(totals.values()) + nowhere, all_italy):
        raise ValueError(f"{year}: the provinces do not add up to Italy")


def main_buyers(
    answer: Mapping[str, Any], year: int, codes: Mapping[str, str], keep: int = 5
) -> dict[str, list[tuple[str, float]]]:
    """The countries each province sells most to, from the largest."""
    names = area_names(answer)
    table: dict[str, dict[str, float]] = {}
    totals: dict[str, float] = {}
    added: dict[str, float] = {}
    for cell in cells(answer):
        if cell.year != str(year) or cell.product != EVERYTHING or not is_province(cell.area):
            continue
        code = province_of(cell.area, names, codes)
        if cell.buyer == WORLD:
            totals[code] = totals.get(code, 0) + cell.value
        # Two letters is a country; the longer codes are groups such as EU27_2020.
        if len(cell.buyer) != 2 or cell.buyer in GROUPS:
            continue
        added[code] = added.get(code, 0) + cell.value
        if cell.buyer not in NO_COUNTRY and cell.value > 0:
            row = table.setdefault(code, {})
            country = COUNTRY.get(cell.buyer, cell.buyer)
            row[country] = row.get(country, 0) + cell.value
    for code, total in totals.items():
        # Before 2000 a few countries are missing from the table: at most 7% of a province, in Sondrio.
        missing = total - added.get(code, 0)
        if not same(added.get(code, 0), total) and not (year < 2000 and abs(missing) <= 0.08 * total):
            raise ValueError(f"{year}, province {code}: the countries do not add up")
    return {code: sorted(row.items(), key=lambda b: (-b[1], b[0]))[:keep] for code, row in table.items()}
