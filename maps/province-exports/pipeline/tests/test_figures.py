import csv
from pathlib import Path
from typing import Any

import pytest

from province_exports.figures import by_product, cells, is_province, main_buyers, plain
from province_exports.places import title

CODES = {"torino": "001", "cagliari": "092", "sassari": "090"}
AREAS = {
    "ITTOT": "Totale",
    "ITC1": "Piemonte",
    "ITC11": "Torino",
    "ITG27": "Cagliari",
    "ITG2B": "Medio Campidano",
    "ITNI1": "Regioni diverse",
    "ITNI13": "Province non specificate",
}
PRODUCTS = ["ALL", "C", "CL29", "CL291", "CM310"]


def answer(
    table: dict[tuple[str, str, str, str], float], buyers: list[str], years: list[str]
) -> dict[str, Any]:
    """An answer in ISTAT's format, from readable keys."""
    axes = [["A"], list(AREAS), PRODUCTS, buyers, years]
    names = ["FREQ", "REF_AREA", "CPA_ATECO2007_COE", "PARTNER_COUNTRY", "TIME_PERIOD"]
    value = {}
    for (area, product, buyer, year), amount in table.items():
        number = 0
        for axis, key in zip(axes, ("A", area, product, buyer, year), strict=True):
            number = number * len(axis) + axis.index(key)
        value[str(number)] = amount
    dimension = {
        name: {"category": {"index": axis, "label": AREAS if name == "REF_AREA" else {}}}
        for name, axis in zip(names, axes, strict=True)
    }
    return {"id": names, "size": [len(axis) for axis in axes], "dimension": dimension, "value": value}


def sales(**change: float) -> dict[tuple[str, str, str, str], float]:
    amounts = {
        ("ITTOT", "ALL"): 200.0,
        ("ITTOT", "CL291"): 120.0,
        ("ITTOT", "CM310"): 80.0,
        ("ITC1", "ALL"): 100.0,  # a region repeats its provinces and must not count
        ("ITC11", "ALL"): 100.0,
        ("ITC11", "CL29"): 90.0,  # a wider group repeats the finer one
        ("ITC11", "CL291"): 90.0,
        ("ITC11", "CM310"): 10.0,
        ("ITG27", "ALL"): 60.0,
        ("ITG27", "CM310"): 60.0,
        ("ITG2B", "ALL"): 30.0,
        ("ITG2B", "CL291"): 30.0,
        ("ITNI1", "ALL"): 10.0,
        ("ITNI13", "ALL"): 10.0,
    }
    amounts[("ITTOT", "ALL")] += change.get("italy", 0)
    amounts[("ITC11", "CL291")] += change.get("cars", 0)
    return {(area, product, "WORLD", "2010"): amount for (area, product), amount in amounts.items()}


def test_every_cell_is_read_back_where_it_was_put() -> None:
    table = sales()
    read = {
        (c.area, c.product, c.buyer, c.year): c.value
        for c in cells(answer(table, ["DE", "WORLD"], ["2010", "2011"]))
    }
    assert read == table


def test_former_provinces_join_the_one_they_came_from() -> None:
    provinces, italy = by_product(answer(sales(), ["WORLD"], ["2010"]), 2010, CODES, ["CL291", "CM310"])
    assert provinces == {"001": [90, 10], "092": [30, 60]}
    assert italy == [120, 80]


def test_another_year_in_the_same_answer_is_left_out() -> None:
    table = sales() | {("ITC11", "CL291", "WORLD", "2011"): 5000.0}
    provinces, _ = by_product(answer(table, ["WORLD"], ["2010", "2011"]), 2010, CODES, ["CL291", "CM310"])
    assert provinces["001"] == [90, 10]


@pytest.mark.parametrize("change", [{"italy": 1}, {"cars": 1}])
def test_figures_that_do_not_add_up_are_refused(change: dict[str, float]) -> None:
    with pytest.raises(ValueError, match="add up"):
        by_product(answer(sales(**change), ["WORLD"], ["2010"]), 2010, CODES, ["CL291", "CM310"])


def test_an_unknown_product_is_refused() -> None:
    with pytest.raises(ValueError, match=r"products\.csv"):
        by_product(answer(sales(), ["WORLD"], ["2010"]), 2010, CODES, ["CL291"])


def sold_to(amounts: dict[str, float]) -> dict[str, Any]:
    return answer({("ITC11", "ALL", b, "2010"): v for b, v in amounts.items()}, list(amounts), ["2010"])


def test_buyers_are_countries_only_from_the_largest() -> None:
    # EU stands for all its members, and QS for unknown places. XS is Serbia, EL Greece.
    amounts = {"DE": 20.0, "EL": 30, "EU": 60, "EU27_2020": 60, "FR": 40, "QS": 90, "WORLD": 200, "XS": 20}
    assert main_buyers(sold_to(amounts), 2010, CODES, keep=2) == {"001": [("FR", 40), ("GR", 30)]}


def test_buyers_must_add_up_to_the_total() -> None:
    with pytest.raises(ValueError, match="countries do not add up"):
        main_buyers(sold_to({"DE": 20.0, "WORLD": 30.0}), 2010, CODES)


def test_only_five_letter_codes_of_real_places_are_provinces() -> None:
    assert [area for area in AREAS if is_province(area)] == ["ITC11", "ITG27", "ITG2B"]


def test_names_match_across_sources() -> None:
    assert plain("Bolzano / Bozen") == plain("Bolzano")
    assert plain("Valle d'Aosta / Vallée d'Aoste") == plain("Aosta")
    assert plain("Reggio di Calabria") == plain("Reggio Calabria") != plain("Reggio nell'Emilia")


def test_district_names_are_written_normally() -> None:
    assert title("REGGIO NELL'EMILIA") == "Reggio nell'Emilia"
    assert title("SAN BENEDETTO DEL TRONTO") == "San Benedetto del Tronto"


def test_product_list_is_complete_and_unique() -> None:
    with (Path(__file__).parents[1] / "province_exports" / "products.csv").open(newline="") as file:
        rows = list(csv.DictReader(file))
    assert all(value for row in rows for key, value in row.items() if not key.startswith("official"))
    for key in ("code", "en", "it"):
        assert len({row[key] for row in rows}) == len(rows)
