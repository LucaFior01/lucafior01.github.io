"""A small invented railway, and random ones."""

from collections.abc import Sequence
from dataclasses import replace

import numpy as np

from traintime.stations import Stations
from traintime.timetable import Call, Train

PLACES = {
    "A": (45.0, 9.0),
    "B": (45.2, 9.2),
    "C": (45.4, 9.4),
    "D": (45.6, 9.6),
    "E": (45.8, 9.8),
    "F": (46.0, 10.0),
    "C2": (45.408, 9.4),  # 0.9 km from C, 14 minutes on foot
}


def train(stops: Sequence[tuple[str, int]], number: str = "", bus: bool = False) -> Train:
    """A train that leaves each stop in the minute it arrives."""
    calls = tuple(Call(name, *PLACES[name], minute, minute) for name, minute in stops)
    return Train("invented", number, calls, bus)


def everywhere() -> Train:
    """Stops at every place, so that each is a station, but lets nobody on or off."""
    passing = train([(name, 10 + k) for k, name in enumerate(PLACES)])
    return replace(passing, calls=tuple(replace(call, board=False, alight=False) for call in passing.calls))


def at(stations: Stations, name: str) -> int:
    return stations.of_stop[(name, *PLACES[name])]


def random_railway(seed: int, count: int = 25) -> list[Train]:
    chance = np.random.default_rng(seed)
    trains = [everywhere()]
    for number in range(count):
        names = chance.permutation(list(PLACES))[: chance.integers(2, 6)]
        times = chance.integers(240, 1300) + np.cumsum(chance.integers(3, 90, len(names)))
        stops = [(str(name), int(minute)) for name, minute in zip(names, times, strict=True)]
        trains.append(train(stops, str(number), bool(chance.random() < 0.2)))
    return trains
