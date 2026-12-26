"""Properties that must always hold, on invented towns with a known answer."""

from itertools import pairwise

import numpy as np
import pandas as pd
import pytest

from commuters.areas import (
    Flows,
    colours,
    join,
    main_towns,
    near_ties,
    overlap,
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


def flows_of(towns: int, *trips: tuple[int, int, float]) -> Flows:
    home, work, people = zip(*trips, strict=True)
    return Flows(towns, np.array(home), np.array(work), np.array(people, dtype=float))


def test_finds_the_known_groups() -> None:
    # Inside a group no town draws much, so the pieces are joined by size alone.
    assert same(join(invented(), [0.5], smallest=9000)[0], TRUTH)


def test_order_of_towns_does_not_matter() -> None:
    flows = invented()
    order = np.random.default_rng(3).permutation(flows.towns)
    shuffled = Flows(flows.towns, order[flows.home], order[flows.work], flows.people)
    assert same(join(shuffled, [0.5], 9000)[0][order], join(flows, [0.5], 9000)[0])


def test_a_town_joins_the_centre_that_draws_enough() -> None:
    flows = flows_of(3, (0, 0, 100), (1, 1, 70), (1, 0, 30), (2, 2, 90), (2, 0, 10))
    high, low, lowest = join(flows, [0.31, 0.3, 0.1], smallest=0)
    assert same(high, np.array([0, 1, 2]))
    assert same(low, np.array([0, 0, 1]))
    assert same(lowest, np.array([0, 0, 0]))


def test_a_big_city_is_not_marked_down_for_its_size() -> None:
    # Town 1 sends 20 people to the city and 5 to a small neighbour. It must not go with the neighbour.
    flows = flows_of(3, (0, 0, 100_000), (1, 1, 75), (1, 0, 20), (1, 2, 5), (2, 2, 95), (2, 1, 5))
    assert same(join(flows, [0.2], smallest=0)[0], np.array([0, 0, 1]))


def test_chains_count_the_whole_area() -> None:
    # 0 goes to 1. A quarter of 1 goes to 2, but only 25 in 200 of the two together.
    flows = flows_of(3, (0, 0, 40), (0, 1, 60), (1, 1, 75), (1, 2, 25), (2, 2, 300))
    first, second = join(flows, [0.2, 0.1], smallest=0)
    assert same(first, np.array([0, 0, 1]))
    assert same(second, np.array([0, 0, 0]))


def test_small_areas_are_no_centres_unless_left_alone() -> None:
    flows = flows_of(3, (0, 0, 1000), (1, 1, 99), (1, 0, 1), (2, 2, 99), (2, 0, 1))
    assert same(join(flows, [0.5], smallest=500)[0], np.array([0, 0, 0]))
    assert same(join(flows, [0.5], smallest=500, alone={2})[0], np.array([0, 0, 1]))


def test_lower_thresholds_only_join_areas() -> None:
    rng = np.random.default_rng(7)
    trips = rng.poisson(rng.gamma(0.05, 40, (80, 80)) + np.eye(80) * 900)
    home, work = np.nonzero(trips)
    flows = Flows(80, home, work, trips[home, work].astype(float))
    steps = join(flows, [0.1, 0.07, 0.05, 0.03], smallest=0)
    counts = [int(area.max()) + 1 for area in steps]
    assert counts == sorted(counts, reverse=True) and counts[0] > counts[-1]
    for finer, coarser in pairwise(steps):
        assert len(set(zip(finer.tolist(), coarser.tolist(), strict=True))) == finer.max() + 1
        assert stay_inside(flows, finer) <= stay_inside(flows, coarser) <= 1
    for threshold, area in zip([0.1, 0.07, 0.05, 0.03], steps, strict=True):  # nothing left to join
        size = int(area.max()) + 1
        table = np.zeros((size, size))
        np.add.at(table, (area[flows.home], area[flows.work]), flows.people)
        share = table / table.sum(axis=1, keepdims=True)
        np.fill_diagonal(share, 0)
        assert share.max() < threshold


def test_thresholds_must_fall() -> None:
    with pytest.raises(ValueError, match="highest"):
        join(invented(), [0.1, 0.2], 0)


def test_near_ties() -> None:
    flows = flows_of(4, (0, 0, 50), (1, 1, 40), (2, 2, 9), (2, 0, 30), (2, 1, 29), (3, 0, 30), (3, 1, 10))
    area = np.array([0, 1, 0, 0])
    assert near_ties(flows, area, np.array([0, 1])) == [(2, 1, 30.0, 29.0)]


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
    flows = flows_of(4, (0, 0, 10), (1, 1, 10), (2, 2, 10), (3, 3, 30))
    assert small_islands(flows, [(0, 1)], under=15) == {2}
    assert small_islands(flows, [(0, 1)], under=25) == {0, 1, 2}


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
