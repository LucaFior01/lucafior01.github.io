"""The sea lanes and the passages that can be closed."""

import random

import pytest

from straits.lanes import PASSAGES, Lanes, Point, Router, clean, crosses, distance_km, load_lanes
from straits.ports import nearest_node


@pytest.fixture(scope="module")
def lanes() -> Lanes:
    return load_lanes()


def test_distance() -> None:
    assert distance_km((0, 0), (0, 0)) == 0
    assert distance_km((0, 0), (180, 0)) == pytest.approx(20015, abs=1)  # half way round
    assert distance_km((179, 10), (-179, 10)) == pytest.approx(distance_km((-1, 10), (1, 10)))  # over the date line


def test_a_line_crosses_a_gate_only_where_the_gate_is() -> None:
    gate: tuple[Point, Point] = ((0, -1), (0, 1))
    assert crosses((-1, 0), (1, 0), gate)
    assert crosses((1, 0), (-1, 0), gate)
    assert not crosses((-1, 2), (1, 2), gate)
    assert not crosses((1, 0), (2, 0), gate)
    assert not crosses((179, 0), (-179, 0), gate)  # the short way, over the date line


def test_cleaning_joins_double_places_and_drops_loose_parts() -> None:
    lanes = clean([((180, 0), (170, 0)), ((-180, 0), (-170, 0)), ((170, 0), (180, 0)), ((0, 0), (1, 0))], set())
    assert lanes.nodes == [(-180, 0), (-170, 0), (170, 0)]
    assert len(lanes.edges) == 2


def test_every_passage_can_be_closed(lanes: Lanes) -> None:
    assert set(lanes.passages) == {passage.id for passage in PASSAGES}
    assert all(lanes.passages.values())


def test_every_place_can_be_reached(lanes: Lanes) -> None:
    assert max(Router(lanes).from_node(0)) < 40_000


@pytest.mark.parametrize("seed", range(4))
def test_closing_never_shortens_and_every_route_works_both_ways(lanes: Lanes, seed: int) -> None:
    pick = random.Random(seed)
    names = sorted(lanes.passages)
    some = pick.sample(names, 3)
    more = sorted({*some, *pick.sample(names, 3)})
    a, b = pick.sample(range(len(lanes.nodes)), 2)
    before, now, later = (Router(lanes, tuple(closed)).from_node(a) for closed in ((), some, more))
    assert all(x <= y <= z for x, y, z in zip(before, now, later, strict=True))
    assert Router(lanes, tuple(some)).from_node(b)[a] == pytest.approx(now[b])


# Ports, the passages closed, and whether ships still find a way.
WAYS: list[tuple[str, Point, Point, tuple[str, ...], bool]] = [
    ("Dubai has only Hormuz", (55.0, 25.3), (72.8, 18.9), ("hormuz",), False),
    ("Fujairah lies outside", (56.4, 25.2), (72.8, 18.9), ("hormuz",), True),
    ("Gdansk has only the Danish straits", (18.7, 54.4), (4.0, 52.0), ("danish",), False),
    ("Odesa has only the Turkish straits", (30.8, 46.5), (12.0, 38.0), ("turkish",), False),
    ("Italy still has Suez", (8.9, 44.4), (-74.0, 40.6), ("gibraltar",), True),
    ("Italy has nothing left", (8.9, 44.4), (-74.0, 40.6), ("gibraltar", "suez"), False),
    ("Jeddah is between two", (39.1, 21.5), (72.8, 18.9), ("suez", "bab-el-mandeb"), False),
    ("Singapore has more straits", (103.8, 1.2), (72.8, 18.9), ("malacca", "sunda", "lombok"), True),
]


@pytest.mark.parametrize(("a", "b", "closed", "open_"), [way[1:] for way in WAYS], ids=[way[0] for way in WAYS])
def test_who_has_a_way_out(lanes: Lanes, a: Point, b: Point, closed: tuple[str, ...], open_: bool) -> None:
    ends = [nearest_node(lanes, place) for place in (a, b)]
    assert (Router(lanes, closed).from_node(ends[0])[ends[1]] < float("inf")) == open_


def test_europe_to_asia_goes_round_africa_without_suez(lanes: Lanes) -> None:
    rotterdam, singapore = (nearest_node(lanes, place) for place in ((4.0, 52.0), (103.8, 1.2)))
    miles = [Router(lanes, closed).from_node(rotterdam)[singapore] / 1.852 for closed in ((), ("suez",))]
    assert miles == [pytest.approx(8_300, rel=0.05), pytest.approx(11_800, rel=0.05)]
