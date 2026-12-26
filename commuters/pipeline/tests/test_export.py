"""What the page loads must agree with itself, on invented towns."""

from typing import Any

import numpy as np
import pytest

from commuters.areas import Flows
from commuters.export import build, by_size, places
from commuters.sources import Towns

# Six towns in two provinces. Town 2 works with the other province's towns.
FLOWS = Flows(
    6,
    np.array([0, 1, 1, 2, 2, 3, 4, 4, 5]),
    np.array([0, 0, 1, 2, 4, 3, 4, 3, 4]),
    np.array([50.0, 20, 10, 10, 30, 40, 60, 5, 25]),
)
TOWNS = Towns(
    ["001001", "001002", "001003", "002001", "002002", "002003"],
    list("ABCDEF"),
    {"001": "One", "002": "Two"},
    np.array([0, 0, 1, 1, 1, 1]),
    ["A", "E"],
)
BORDERS = [(0, 1), (1, 2), (2, 3), (3, 4), (4, 5), (2, 4)]


@pytest.fixture
def page() -> dict[str, Any]:
    area = np.array([1, 1, 0, 0, 0, 0])
    return build(
        TOWNS,
        FLOWS,
        BORDERS,
        {0.25: (area, 0.5), 0.35: (np.arange(6), 0.0)},
    )


def test_commuters_add_up(page: dict[str, Any]) -> None:
    assert sum(page["commuters"]) == sum(page["jobs"]) == FLOWS.total
    for town, found in enumerate(page["to"]):
        assert page["stay"][town] + sum(found[1::2]) == page["commuters"][town]
    for town, found in enumerate(page["from"]):
        assert page["stay"][town] + sum(found[1::2]) == page["jobs"][town]


def test_areas_are_numbered_from_the_largest(page: dict[str, Any]) -> None:
    assert page["steps"][1]["area"] == [1, 1, 0, 0, 0, 0]
    assert by_size(FLOWS, np.array([1, 1, 0, 0, 0, 0])).tolist() == [1, 1, 0, 0, 0, 0]


def test_a_town_grouped_with_another_province_counts_as_moved(page: dict[str, Any]) -> None:
    step = page["steps"][1]
    assert step["province"] == [1, 0]
    assert step["moved"] == [pytest.approx(1 / 6, abs=1e-4), pytest.approx(40 / FLOWS.total, abs=1e-4)]
    assert step["unsteady"] == 0.5
    assert step["likeIstat"] == 1


def test_shares_inside(page: dict[str, Any]) -> None:
    assert page["steps"][1]["inside"] == 1
    assert page["allProvincesInside"] == pytest.approx(220 / 250)


def test_places_of_work_run_from_the_most_common() -> None:
    home, work = np.zeros(7, int), np.arange(7)
    people = np.array([99.0, 1, 6, 3, 9, 2, 7])
    assert places(Flows(7, home, work, people), home, work)[0] == [4, 9, 6, 7, 2, 6, 3, 3, 5, 2]
