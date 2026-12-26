"""Joins the stops of all timetables into stations, and finds which are close enough to walk."""

from dataclasses import dataclass

import numpy as np
import pandas as pd
from numpy.typing import NDArray
from scipy.cluster.hierarchy import fcluster, linkage
from scipy.spatial import cKDTree

from traintime.timetable import Train

Ints = NDArray[np.int64]
Floats = NDArray[np.float64]

SAME = 0.4
"""Kilometres. Stops no further apart are one station: each file has its own point for it."""
WALK = 1.2
"""Kilometres in a straight line. Stations this close are joined on foot."""
DETOUR, SPEED = 1.3, 5.0
"""Streets are longer than a straight line; five kilometres an hour."""


def on_plane(lat: Floats, lon: Floats) -> Floats:
    """Kilometres on a flat map, close enough for short distances within Italy."""
    return np.column_stack([lat * 111.2, lon * 111.2 * np.cos(np.radians(lat))])


@dataclass(frozen=True)
class Stations:
    table: pd.DataFrame
    """name, lat, lon, calls, fast (calls of long-distance trains), one row per station."""
    of_stop: dict[tuple[str, float, float], int]
    walks: list[tuple[int, int, int]]
    """From, to and whole minutes on foot, in both directions."""


def join(trains: list[Train]) -> Stations:
    calls = pd.DataFrame(
        [
            (call.name, call.lat, call.lon, train.fast, train.source == "trenitalia")
            for train in trains
            for call in train.calls
        ],
        columns=["name", "lat", "lon", "fast", "main_file"],
    )
    stops = calls.groupby(["name", "lat", "lon", "main_file"], as_index=False).agg(
        calls=("fast", "size"), fast=("fast", "sum")
    )
    plane = on_plane(stops.lat.to_numpy(), stops.lon.to_numpy())
    # "complete": a group may grow only while its two furthest stops stay this close.
    group = fcluster(linkage(plane, "complete"), SAME, "distance")
    stops["station"] = np.unique(group, return_inverse=True)[1]
    # The name and place come from Trenitalia's file where it has the station.
    ranked = stops.sort_values(["main_file", "calls"], ascending=False).groupby("station")
    table = ranked.agg(
        name=("name", "first"),
        lat=("lat", "first"),
        lon=("lon", "first"),
        calls=("calls", "sum"),
        fast=("fast", "sum"),
    ).sort_index()
    where = on_plane(table.lat.to_numpy(), table.lon.to_numpy())
    walks = []
    for a, b in cKDTree(where).query_pairs(WALK):
        kilometres = float(np.hypot(*(where[a] - where[b])))
        minutes = int(np.ceil(kilometres * DETOUR / SPEED * 60))
        walks += [(a, b, minutes), (b, a, minutes)]
    of_stop = {
        (name, lat, lon): int(station)
        for name, lat, lon, station in zip(stops.name, stops.lat, stops.lon, stops.station, strict=True)
    }
    return Stations(table, of_stop, sorted(walks))
