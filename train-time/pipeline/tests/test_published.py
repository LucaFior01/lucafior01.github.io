"""The files the page loads."""

import json
from pathlib import Path

import numpy as np
from invented import PLACES, everywhere, train
from numpy.typing import NDArray

from traintime import export, journeys
from traintime.stations import SAME, WALK, join, on_plane

DATA = Path(__file__).resolve().parents[2] / "data"
ABOUT = json.loads((DATA / "stations.json").read_text("utf-8"))
STATIONS = ABOUT["stations"]
SARDINIA = {90, 91, 92, 95, 111}
"""Its provinces, by number."""


def published() -> NDArray[np.uint16]:
    """All journeys, one row per station of departure."""
    table = np.zeros((len(STATIONS), len(STATIONS)), np.uint16)
    provinces = np.array([station[4] for station in STATIONS])
    for path in (DATA / "from").glob("*.bin"):
        rows = np.frombuffer(path.read_bytes(), "<u2").reshape(-1, len(STATIONS))
        table[provinces == int(path.stem)] = rows.cumsum(axis=1, dtype=np.uint16).cumsum(
            axis=0, dtype=np.uint16
        )
    return table


def test_packing_keeps_every_part() -> None:
    minutes = np.array([[0, 1440, 95, journeys.NO_JOURNEY]])
    trains = np.array([[0, 9, 1, 0]])
    bus = np.array([[0, 1, 0, 0]])
    ((here, far, near, none),) = export.packed(minutes, trains, bus)
    assert (here, near, none) == (0, 95, 0xFFFF)
    assert (far & 2047, far >> 11 & 15, far >> 15) == (1440, 8, 1)


def test_differences_can_be_undone() -> None:
    table = np.array([[5, 65535, 0], [65535, 3, 3]], np.uint16)
    undone = export.differences(table).cumsum(axis=1, dtype=np.uint16).cumsum(axis=0, dtype=np.uint16)
    assert (undone == table).all()


def test_no_journey_beats_the_fastest_train() -> None:
    """Three hundred kilometres an hour is the most any train does, and no line is straight."""
    table = published()
    lon, lat = np.radians(np.array([station[1:3] for station in STATIONS])).T
    half = (
        np.sin((lat[:, None] - lat) / 2) ** 2
        + np.cos(lat[:, None]) * np.cos(lat) * np.sin((lon[:, None] - lon) / 2) ** 2
    )
    kilometres = 2 * 6371 * np.arcsin(np.sqrt(half))
    there = (table != 0xFFFF) & ~np.eye(len(STATIONS), dtype=bool)
    hours = (table & 2047) / 60
    # Times are in whole minutes, so a short hop can look a minute quicker than it is.
    assert (kilometres[there] <= 300 * (hours[there] + 1 / 60)).all()


def test_published_journeys_are_whole() -> None:
    table = published()
    assert (np.diag(table) == 0).all()
    there = table != 0xFFFF
    assert ((table & 2047)[there] <= export.LONGEST).all()
    assert (table[there] >> 11 & 15).max() < journeys.MOST_TRAINS
    # Rome reaches most of Italy, and nothing on Sardinia.
    rome = next(k for k, station in enumerate(STATIONS) if station[0] == "Roma Termini")
    assert there[rome].mean() > 0.9
    sardinian = [k for k, station in enumerate(STATIONS) if station[4] in SARDINIA]
    assert not there[rome][sardinian].any()


def test_every_town_has_a_station_nearby_or_none() -> None:
    assert len(ABOUT["station"]) == len(ABOUT["away"]) == 7904
    for station, away in zip(ABOUT["station"], ABOUT["away"], strict=True):
        assert -1 <= station < len(STATIONS)
        assert 0 <= away <= 10
    for k, station in enumerate(STATIONS):
        assert ABOUT["station"][station[3]] == k


def test_stops_join_only_when_close_and_walks_go_both_ways() -> None:
    twin = train([("A", 480), ("B", 500)])
    stations = join([everywhere(), twin])
    assert len(stations.table) == len(PLACES)
    where = on_plane(stations.table.lat.to_numpy(), stations.table.lon.to_numpy())
    pairs = {(a, b) for a, b, _ in stations.walks}
    assert pairs and pairs == {(b, a) for a, b in pairs}
    for a, b in pairs:
        assert SAME < float(np.hypot(*(where[a] - where[b]))) <= WALK
