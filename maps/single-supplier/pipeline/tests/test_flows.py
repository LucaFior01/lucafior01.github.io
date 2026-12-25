import json
from pathlib import Path
from typing import Any

import numpy as np
import polars as pl
import pytest

from single_supplier.flows import YEARS, combine, pack, read_shapes
from single_supplier.places import shape_of
from single_supplier.products import PRODUCTS
from single_supplier.silent import silent

MAP = Path(__file__).parents[2]
PLACES = {1: "ITA", 2: "CHN", 3: "TWN", 4: "OTH", 5: "OTH"}


def rows(*lines: tuple[int, int, str, float, int]) -> pl.DataFrame:
    return pl.DataFrame(lines, schema=["i", "j", "k", "v", "t"], orient="row")


def test_codes_of_one_product_are_added_up() -> None:
    table = combine(rows((2, 1, "282520", 10, 2020), (2, 1, "283691", 5, 2020)), PLACES)
    assert table.rows() == [("lithium", "ITA", "CHN", 2020, 15.0)]


def test_nobody_buys_from_itself() -> None:
    # Two places without a shape become one, so trade between them disappears.
    assert combine(rows((4, 5, "850760", 10, 2020)), PLACES).is_empty()


def test_value_is_kept_and_order_does_not_matter() -> None:
    lines = [(2, 1, "850760", 10.0, 2017), (3, 1, "850760", 7.0, 2023), (1, 2, "850511", 4.0, 2020)]
    packed: dict[str, Any] = pack(combine(rows(*lines), PLACES), {})
    assert packed == pack(combine(rows(*reversed(lines)), PLACES), {})
    total = sum(sum(flow[2:]) for flows in packed["flows"].values() for flow in flows)
    assert total == 21


def test_an_unknown_country_stops_the_build() -> None:
    with pytest.raises(pl.exceptions.InvalidOperationError):
        combine(rows((99, 1, "850760", 10, 2020)), PLACES)


def test_taiwan_and_places_without_a_shape() -> None:
    shapes = frozenset({"ITA", "TWN"})
    assert [shape_of(code, shapes) for code in ("ITA", "S19", "GIB")] == ["ITA", "TWN", "OTH"]


def test_no_code_is_in_two_products() -> None:
    codes = [code for group in PRODUCTS.values() for code in group]
    assert len(codes) == len(set(codes))


def test_silent_countries_are_found_and_the_rest_are_not() -> None:
    # Twenty countries that all trade. Four stop reporting, so what they sell each other vanishes.
    trade = np.random.default_rng(7).uniform(1e6, 1e7, (20, 20))
    np.fill_diagonal(trade, 0)
    assert silent(trade) == []
    quiet = [3, 8, 9, 15]
    trade[np.ix_(quiet, quiet)] = 0
    assert silent(trade) == quiet
    assert silent(trade[::-1, ::-1]) == [19 - index for index in reversed(quiet)]


@pytest.fixture(scope="module")
def published() -> dict[str, Any]:
    data: dict[str, Any] = json.loads((MAP / "data" / "flows.json").read_text())
    return data


def test_published_countries_have_a_shape(published: dict[str, Any]) -> None:
    shapes = read_shapes(MAP.parents[1] / "boundaries" / "world.topo.json")
    assert set(published["countries"]) - shapes == {"OTH"}
    assert "TWN" in published["countries"]


def test_published_flows_are_well_formed(published: dict[str, Any]) -> None:
    assert published["years"] == list(YEARS)
    assert set(published["flows"]) == set(PRODUCTS)
    for flows in published["flows"].values():
        assert len({(buyer, seller) for buyer, seller, *_ in flows}) == len(flows)
        for buyer, seller, *values in flows:
            assert buyer != seller
            assert len(values) == len(YEARS) and min(values) >= 0 and any(values)


def test_published_silent_countries(published: dict[str, Any]) -> None:
    quiet = {int(year): set(codes) for year, codes in published["silent"].items()}
    assert set(quiet) == set(YEARS)
    # Russia stopped publishing its trade in 2022. The largest traders never did.
    assert [year for year in YEARS if "RUS" in quiet[year]] == [2022, 2023]
    for codes in quiet.values():
        assert not codes & {"USA", "CHN", "DEU", "ITA", "JPN", "KOR", "TWN", "MEX", "VNM", "IND"}
