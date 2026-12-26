import json
from pathlib import Path
from typing import Any

import polars as pl
import pytest

from sanctions_detour.goods import EU, EUROSTAT_CODES, GROUP_OF, LIST, SANCTIONING
from sanctions_detour.trade import YEARS, bloc, flows, pack, read_shapes, vanished, with_russia

MAP = Path(__file__).parents[2]
PLACES = {1: "ITA", 2: "KGZ", 3: "RUS", 4: "USA", 5: "OTH", 6: "CHN"}


def table(*lines: tuple[int, int, str, float]) -> pl.DataFrame:
    return pl.DataFrame(lines, schema=["i", "j", "k", "v"], orient="row")


def test_the_list_has_fifty_codes_and_the_map_keeps_48() -> None:
    codes = [code for group in LIST.values() for code in group]
    assert len(codes) == len(set(codes)) == 50
    assert len(GROUP_OF) == 48
    assert set(GROUP_OF) <= set(EUROSTAT_CODES)
    # The old code for solar panels must not slip in.
    assert not {"854140", "854149"} & set(EUROSTAT_CODES)


def test_each_flow_is_of_one_kind() -> None:
    rows = flows(
        table(
            (1, 2, "854231", 10),  # Italy to Kyrgyzstan: bought
            (4, 2, "854231", 5),  # the United States to Kyrgyzstan: bought
            (2, 3, "854231", 7),  # Kyrgyzstan to Russia: sold
            (1, 3, "854231", 3),  # Italy to Russia: sold, not bought
            (1, 2, "610910", 20),  # T-shirts: other
            (1, 2, "870323", 90),  # cars: left out of the comparison
            (1, 2, "270900", 90),  # oil: left out too
            (6, 2, "854231", 50),  # China doesn't sanction Russia
            (1, 4, "854231", 60),  # between sanctioning countries
        ),
        PLACES,
        2023,
    )
    found = {(kind, place, partner): value for kind, place, partner, _, value, _ in rows.rows()}
    assert found == {
        ("bought", "KGZ", "EUU"): 10,
        ("bought", "KGZ", "USA"): 5,
        ("sold", "KGZ", ""): 7,
        ("sold", "ITA", ""): 3,
        ("other", "KGZ", ""): 20,
    }


def test_order_does_not_matter_and_value_is_kept() -> None:
    lines = [(1, 2, "854231", 10.0), (4, 2, "845710", 5.0), (2, 3, "854231", 7.0)]
    one = pack(flows(table(*lines), PLACES, 2023), {})
    assert one == pack(flows(table(*reversed(lines)), PLACES, 2023), {})
    data: dict[str, Any] = one
    assert sum(sum(line[1:]) for line in data["bought"]["KGZ"]) == 15
    assert sum(sum(line[1:]) for line in data["from"]["KGZ"]) == 15


def test_sellers_are_grouped() -> None:
    assert [bloc(code) for code in ("ITA", "USA", "NOR", "")] == ["EUU", "USA", "OTH", ""]
    assert len(EU) == 27 and len(set(SANCTIONING)) == len(SANCTIONING)


def test_a_partner_that_vanishes_is_missing_not_zero() -> None:
    before = [{"BLR": 9.0, "KGZ": 5.0, "FJI": 1.0}, {"BLR": 8.0, "KGZ": 5.0}]
    # Fiji didn't trade every year, so its zero may be real.
    assert vanished(before, {"KGZ": 6.0}) == {"BLR"}
    assert with_russia(table((2, 3, "x", 4), (3, 2, "y", 5), (1, 2, "x", 9)), PLACES) == {"KGZ": 9}


@pytest.fixture(scope="module")
def published() -> dict[str, Any]:
    data: dict[str, Any] = json.loads((MAP / "data" / "trade.json").read_text())
    return data


def test_published_places_have_a_shape(published: dict[str, Any]) -> None:
    shapes = read_shapes(MAP.parent / "website" / "boundaries" / "world.topo.json")
    for kind in ("bought", "sold", "from", "other"):
        assert set(published[kind]) <= shapes
    assert not set(published["bought"]) & set(SANCTIONING)


def test_published_lines_are_well_formed(published: dict[str, Any]) -> None:
    assert published["years"] == list(YEARS)
    for kind in ("bought", "sold", "from"):
        for lines in published[kind].values():
            assert len({line[0] for line in lines}) == len(lines)
            for _, *values in lines:
                assert len(values) == len(YEARS) and min(values) >= 0 and any(values)


def test_russia_reported_until_2021(published: dict[str, Any]) -> None:
    unseen = published["unseen"]
    assert [year for year in YEARS if unseen[str(year)]] == [2022, 2023, 2024]
    for places in unseen.values():
        assert not set(places) & {*SANCTIONING, "CHN", "HKG", "TUR", "KAZ", "KGZ", "ARM", "IND"}
