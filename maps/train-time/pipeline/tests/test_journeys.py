"""Journeys on invented railways: known answers, then what must hold on any railway."""

from dataclasses import replace
from itertools import pairwise

import numpy as np
import pytest
from invented import PLACES, at, everywhere, random_railway, train
from numpy.typing import NDArray

from traintime import journeys
from traintime.stations import Stations, join
from traintime.timetable import Train

NONE = journeys.NO_JOURNEY


type Table = NDArray[np.int64]


def solve(trains: list[Train], change: int = journeys.CHANGE) -> tuple[Stations, Table, Table, Table]:
    stations = join(trains)
    net = journeys.network(trains, stations)
    minutes, used, bus = journeys.fastest(net, np.arange(len(stations.table)), change)
    return stations, minutes.astype(np.int64), used.astype(np.int64), bus.astype(np.int64)


def between(trains: list[Train], start: str, goal: str) -> tuple[int, int, int]:
    stations, minutes, used, bus = solve(trains)
    a, b = at(stations, start), at(stations, goal)
    return int(minutes[a, b]), int(used[a, b]), int(bus[a, b])


def test_the_fastest_train_of_the_day_counts() -> None:
    slow, fast = train([("A", 480), ("B", 540)]), train([("A", 900), ("B", 930)])
    assert between([everywhere(), slow, fast], "A", "B") == (30, 1, 0)


@pytest.mark.parametrize(("departure", "expected"), [(548, 90), (547, 150)])
def test_a_change_needs_eight_minutes(departure: int, expected: int) -> None:
    trains = [
        everywhere(),
        train([("A", 480), ("B", 540)]),
        train([("B", departure), ("C", departure + 22)]),
        train([("B", 608), ("C", 630)]),
    ]
    assert between(trains, "A", "C") == (expected, 2, 0)


def test_staying_on_the_train_needs_no_change_time() -> None:
    assert between([everywhere(), train([("A", 480), ("B", 500), ("C", 520)])], "A", "C") == (40, 1, 0)


def test_two_stations_can_be_joined_on_foot() -> None:
    walk = 14
    trains = [everywhere(), train([("A", 480), ("C", 500)]), train([("C2", 530), ("D", 550)])]
    assert between(trains, "A", "D") == (70, 2, 0)
    # A walk alone is not a journey by train, but a short stroll to the train is part of one.
    assert between(trains, "C", "D") == (walk + 20, 1, 0)
    late = [*trains[:2], train([("C2", 521), ("D", 541)])]
    assert between(late, "A", "D") == (NONE, 0, 0)


def test_the_journey_with_fewer_trains_wins_a_tie_and_then_the_one_without_buses() -> None:
    trains = [
        everywhere(),
        train([("A", 480), ("B", 500)]),
        train([("B", 510), ("C", 540)]),
        train([("A", 700), ("D", 730), ("C", 760)]),
    ]
    assert between(trains, "A", "C") == (60, 1, 0)
    buses = [everywhere(), train([("A", 480), ("B", 500)], bus=True), train([("A", 480), ("B", 500)])]
    assert between(buses, "A", "B") == (20, 1, 0)
    assert between(buses[:2], "A", "B") == (20, 1, 1)


def test_trains_after_eleven_at_night_or_before_five_are_not_started() -> None:
    trains = [everywhere(), train([("A", 1380), ("B", 1400)]), train([("A", 299), ("C", 320)])]
    assert between(trains, "A", "B")[0] == NONE
    assert between(trains, "A", "C")[0] == NONE


def test_a_journey_may_end_on_a_train_of_the_next_day() -> None:
    trains = [everywhere(), train([("A", 1300), ("B", 1320)]), train([("B", 360), ("C", 400)])]
    assert between(trains, "A", "C") == (1440 + 400 - 1300, 2, 0)


def test_a_stop_can_be_for_boarding_only() -> None:
    stops = train([("A", 480), ("B", 500), ("C", 520)])
    calls = (stops.calls[0], replace(stops.calls[1], alight=False), stops.calls[2])
    trains = [everywhere(), replace(stops, calls=calls)]
    assert between(trains, "A", "B")[0] == NONE
    assert between(trains, "B", "C")[0] == 20


@pytest.mark.parametrize("seed", range(12))
def test_less_time_for_changes_never_makes_a_journey_slower(seed: int) -> None:
    trains = random_railway(seed)
    results = [solve(trains, change)[1] for change in (0, 5, 8, 20)]
    for quick, slow in pairwise(results):
        assert (quick <= slow).all()


@pytest.mark.parametrize("seed", range(12))
def test_another_train_never_makes_a_journey_slower(seed: int) -> None:
    trains = random_railway(seed)
    assert (solve(trains)[1] <= solve(trains[:-5])[1]).all()


@pytest.mark.parametrize("seed", range(12))
def test_the_journey_told_can_be_travelled(seed: int) -> None:
    """No change is shorter than the minimum, every leg is a real train, and the total is right."""
    trains = random_railway(seed)
    stations, minutes, used, bus = solve(trains)
    net = journeys.network(trains, stations)
    walk = {(a, b): m for a, b, m in stations.walks}
    told = 0
    for a in range(len(PLACES)):
        for b in range(len(PLACES)):
            legs = journeys.tell(net, a, b) if a != b and minutes[a, b] != NONE else []
            if not legs:
                continue
            told += 1
            assert len(legs) == used[a, b]
            for leg in legs:
                ridden = trains[leg.train % len(trains)]
                later = 1440 * (leg.train // len(trains))
                calls = [(stations.of_stop[c.name, c.lat, c.lon], c.leave + later) for c in ridden.calls]
                assert calls.index((leg.board, leg.leave)) < calls.index((leg.alight, leg.arrive))
            for one, other in pairwise(legs):
                on_foot = 0 if one.alight == other.board else walk[one.alight, other.board]
                assert other.leave - one.arrive >= on_foot + journeys.CHANGE
            first, last = legs[0], legs[-1]
            assert journeys.FIRST <= first.leave < journeys.LAST
            before = 0 if first.board == a else walk[a, first.board]
            after = 0 if last.alight == b else walk[last.alight, b]
            assert last.arrive + after - first.leave + before == minutes[a, b]
            assert bus[a, b] == any(trains[leg.train % len(trains)].bus for leg in legs)
    assert told > 5
