"""Properties that must always hold, on invented towns with a known answer."""

import numpy as np
import pandas as pd
import pytest

from commuters.areas import (
    Flows,
    colours,
    group,
    main_towns,
    overlap,
    score,
    small_islands,
    stay_inside,
    with_main_town,
)
from commuters.sources import flows_from, shared_borders

GROUPS, SIZE = 12, 15
TRUTH = np.repeat(np.arange(GROUPS), SIZE)


def invented(seed: int = 0) -> Flows:
    """Twelve groups of fifteen towns: many trips inside a group, few across."""
    towns = GROUPS * SIZE
    mean = np.where(TRUTH[:, None] == TRUTH[None, :], 40.0, 0.5) + np.eye(towns) * 300
    trips = np.random.default_rng(seed).poisson(mean)
    home, work = np.nonzero(trips)
    return Flows(towns, home, work, trips[home, work].astype(float))


def same(one: np.ndarray, other: np.ndarray) -> bool:
    """The same groups, whatever their numbers."""
    pairs = len(set(zip(one.tolist(), other.tolist(), strict=True)))
    return pairs == len(set(one.tolist())) == len(set(other.tolist()))


def test_finds_the_known_groups() -> None:
    assert same(group(invented(), 1.0, seed=1), TRUTH)


def test_order_of_towns_does_not_matter() -> None:
    flows = invented()
    order = np.random.default_rng(3).permutation(flows.towns)
    shuffled = Flows(flows.towns, order[flows.home], order[flows.work], flows.people)
    assert same(group(shuffled, 1.0, seed=1)[order], group(flows, 1.0, seed=1))


def test_every_town_has_one_area_and_numbers_have_no_gaps() -> None:
    area = group(invented(), 6.0, seed=1)
    assert len(area) == GROUPS * SIZE
    assert sorted(set(area.tolist())) == list(range(area.max() + 1))


def test_finer_gives_more_areas_and_fewer_people_staying() -> None:
    flows = invented()
    coarse, fine = group(flows, 1.0, seed=1), group(flows, 40.0, seed=1)
    assert fine.max() > coarse.max()
    assert stay_inside(flows, fine) < stay_inside(flows, coarse) < 1
    assert stay_inside(flows, np.zeros(flows.towns, dtype=np.int64)) == 1


def test_true_groups_score_best() -> None:
    flows = invented()
    wrong = TRUTH.copy()
    wrong[0] = 1
    assert score(flows, TRUTH, 1.0) > score(flows, wrong, 1.0)


def test_altered_flows_keep_about_the_same_total() -> None:
    flows = invented()
    assert flows.altered(5).total == pytest.approx(flows.total, rel=0.02)
    assert flows.altered(5).total == flows.altered(5).total


def test_steadiness() -> None:
    flows = invented()
    main = main_towns(flows, TRUTH)
    assert (TRUTH[main] == np.arange(GROUPS)).all()
    moved = TRUTH.copy()
    town = next(t for t in range(SIZE) if t != main[0])
    moved[town] = 5
    steady = with_main_town(TRUTH, main, [TRUTH, moved])
    assert steady[town] == 0.5
    assert (np.delete(steady, town) == 1).all()


def test_overlap() -> None:
    people = np.ones(4)
    assert overlap(people, np.array([0, 0, 1, 1]), np.array([1, 1, 0, 0])) == 1
    assert overlap(people, np.array([0, 0, 0, 0]), np.array([0, 0, 0, 1])) == 0.75
    # Splitting an area in two loses a half: small pieces don't count as a match.
    assert overlap(people, np.array([0, 0, 1, 1]), np.array([0, 0, 0, 0])) == 0.5


def test_small_islands_need_the_sea_all_round() -> None:
    flows = Flows(3, np.array([0, 1, 2]), np.array([0, 1, 2]), np.array([10.0, 10.0, 10.0]))
    assert small_islands(flows, np.array([0, 1, 2]), [(0, 1)]) == {2}
    assert small_islands(flows, np.array([0, 1, 2]), [(0, 1)], under=5) == set()


def test_neighbours_never_share_a_colour() -> None:
    borders = [(0, 1), (1, 2), (2, 0), (2, 3)]
    area = np.array([0, 1, 2, 3])
    given = colours(area, borders, {0: 1, 1: 1, 3: 2}, count=3)
    assert all(given[i] != given[j] for i, j in borders)
    with pytest.raises(ValueError, match="not enough"):
        colours(area, borders, {}, count=2)


def test_shared_borders_come_from_shared_lines() -> None:
    units = {"geometries": [{"arcs": [[0, 1]]}, {"arcs": [[~1, 2]]}, {"arcs": [[[3]], [[4]]]}]}
    assert shared_borders({"objects": {"units": units}}) == [(0, 1)]


def test_a_town_missing_on_either_side_is_an_error() -> None:
    table = pd.DataFrame({"Procom_res": ["001"], "Procom_lav": ["002"], "Pendolari": [3]})
    with pytest.raises(ValueError, match="outlines lack"):
        flows_from(table, ["001"])
    with pytest.raises(ValueError, match="matrix lacks"):
        flows_from(table, ["001", "002"])
