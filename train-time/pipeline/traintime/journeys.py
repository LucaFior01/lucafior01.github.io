"""The fastest journey of the day between stations, by the connection scan algorithm.

A connection is one train going from one stop to the next. All connections are
read once in order of departure. Each can be taken by whoever is already on the
train, or has reached its stop early enough; whoever takes it may reach the next
stop earlier than known so far. One reading gives the earliest arrival
everywhere for one starting time (Dibbelt, Pajor, Strasser and Wagner, 2013).
"""

from dataclasses import dataclass

import numpy as np
from numba import njit, prange
from numpy.typing import NDArray

from traintime.stations import Ints, Stations
from traintime.timetable import Train

DAY = 1440
FIRST, LAST = 5 * 60, 23 * 60
"""Journeys start between these times."""
CHANGE = 8
"""Minutes between two trains."""
MOST_TRAINS = 12
NEVER = 10**6
NO_JOURNEY = 0xFFFF

TRAIN, FROM, TO, LEAVE, ARRIVE, BOARD, ALIGHT, BUS = range(8)


@dataclass(frozen=True)
class Network:
    stations: int
    trains: int
    links: Ints
    """One row per connection, today's and tomorrow's, in order of departure."""
    walk_start: Ints
    """Row of `walks` where each station's walks begin, and one more at the end."""
    walks: Ints
    """Where each walk leads and its minutes."""


def network(trains: list[Train], stations: Stations) -> Network:
    rows = []
    for number, train in enumerate(trains):
        at = [stations.of_stop[call.name, call.lat, call.lon] for call in train.calls]
        for k, (here, there) in enumerate(zip(train.calls, train.calls[1:], strict=False)):
            row = (number, at[k], at[k + 1], here.leave, there.arrive, here.board, there.alight, train.bus)
            rows.append(row)
    today = np.array(rows, dtype=np.int64).reshape(-1, 8)
    tomorrow = today + np.array([len(trains), 0, 0, DAY, DAY, 0, 0, 0])
    links = np.concatenate([today, tomorrow])
    place = np.tile(np.arange(len(today)), 2)
    links = links[np.lexsort((place, links[:, ARRIVE], links[:, LEAVE]))]
    walks = np.array(stations.walks, dtype=np.int64).reshape(-1, 3)
    count = len(stations.table)
    return Network(
        count,
        2 * len(trains),
        links,
        np.searchsorted(walks[:, 0], np.arange(count + 1)),
        walks[:, 1:],
    )


@njit(cache=True)
def _starts(origin, links, walk_start, walks):  # type: ignore[no-untyped-def]
    """Moments worth leaving at: just in time for each train here or a walk away."""
    moments = set()
    moments.add(-1)
    for k in range(len(links)):
        if links[k, BOARD] == 0:
            continue
        stop, leave = links[k, FROM], links[k, LEAVE]
        if stop == origin:
            moments.add(leave)
        else:
            for w in range(walk_start[origin], walk_start[origin + 1]):
                if walks[w, 0] == stop:
                    moments.add(leave - walks[w, 1])
    return np.array([m for m in sorted(moments) if FIRST <= m < LAST])


@njit(cache=True)
def _scan(origin, start, stations, trains, links, walk_start, walks, change):  # type: ignore[no-untyped-def]
    """Earliest arrival at each station using at most k trains, for one starting moment.

    Also whether a replacement bus is used, and for each arrival the connection it
    came by and where its train was boarded, to tell the journey afterwards.
    """
    arrive = np.full((MOST_TRAINS + 1, stations), NEVER, np.int64)
    bus = np.zeros((MOST_TRAINS + 1, stations), np.uint8)
    came = np.full((MOST_TRAINS + 1, stations, 2), -1, np.int64)
    taken = np.full(trains, MOST_TRAINS + 1, np.int64)
    boarded = np.full(trains, -1, np.int64)
    ridden = np.zeros(trains, np.uint8)
    arrive[:, origin] = start
    for w in range(walk_start[origin], walk_start[origin + 1]):
        arrive[:, walks[w, 0]] = start + walks[w, 1]
    row = np.searchsorted(links[:, LEAVE], start)
    while row < len(links) and links[row, LEAVE] < start + DAY:
        train, here, there = links[row, TRAIN], links[row, FROM], links[row, TO]
        leave, reach = links[row, LEAVE], links[row, ARRIVE]
        if links[row, BOARD]:
            for k in range(min(taken[train] - 1, MOST_TRAINS)):
                # The first train needs no time to change, but must leave before the day is over.
                if came[k, here, 0] < 0 and leave >= LAST:
                    continue
                spare = 0 if k == 0 else change
                if arrive[k, here] + spare <= leave:
                    taken[train] = k + 1
                    boarded[train] = row
                    ridden[train] = bus[k, here] or links[row, BUS]
                    break
        k = taken[train]
        if k <= MOST_TRAINS and links[row, ALIGHT] and reach <= start + DAY:
            for walk in range(walk_start[there] - 1, walk_start[there + 1]):
                on_foot = walk >= walk_start[there]
                stop = walks[walk, 0] if on_foot else there
                when = reach + walks[walk, 1] if on_foot else reach
                for trains_used in range(k, MOST_TRAINS + 1):
                    known = arrive[trains_used, stop]
                    if when > known or (when == known and ridden[train] >= bus[trains_used, stop]):
                        break
                    arrive[trains_used, stop] = when
                    bus[trains_used, stop] = ridden[train]
                    came[trains_used, stop, 0] = row
                    came[trains_used, stop, 1] = boarded[train]
        row += 1
    return arrive, bus, came


@njit(parallel=True, cache=True)
def _fastest(origins, stations, trains, links, walk_start, walks, change):  # type: ignore[no-untyped-def]
    minutes = np.full((len(origins), stations), NO_JOURNEY, np.uint16)
    used = np.zeros((len(origins), stations), np.uint8)
    buses = np.zeros((len(origins), stations), np.uint8)
    for o in prange(len(origins)):
        minutes[o, origins[o]] = 0
        for start in _starts(origins[o], links, walk_start, walks):
            arrive, bus, _ = _scan(origins[o], start, stations, trains, links, walk_start, walks, change)
            for stop in range(stations):
                best = arrive[MOST_TRAINS, stop]
                if best >= NEVER:
                    continue
                k = 0
                while arrive[k, stop] > best:
                    k += 1
                better = (best - start, k, bus[k, stop])
                if better < (minutes[o, stop], used[o, stop], buses[o, stop]):
                    minutes[o, stop], used[o, stop], buses[o, stop] = better
    return minutes, used, buses


def fastest(
    net: Network, origins: Ints, change: int = CHANGE
) -> tuple[NDArray[np.uint16], NDArray[np.uint8], NDArray[np.uint8]]:
    """For each origin and station: minutes, trains used, and 1 if one of them is a bus.

    Among equally fast journeys the one with fewer trains counts, then one without buses.
    """
    found = _fastest(
        np.asarray(origins), net.stations, net.trains, net.links, net.walk_start, net.walks, change
    )
    return found  # type: ignore[no-any-return]


@dataclass(frozen=True)
class Leg:
    train: int
    board: int
    leave: int
    alight: int
    arrive: int


def tell(net: Network, origin: int, goal: int, change: int = CHANGE) -> list[Leg]:
    """The trains of the fastest journey, to be compared with a journey planner."""
    best: tuple[int, int, int] | None = None
    legs: list[Leg] = []
    for start in _starts(origin, net.links, net.walk_start, net.walks):
        arrive, bus, came = _scan(
            origin, start, net.stations, net.trains, net.links, net.walk_start, net.walks, change
        )
        when = int(arrive[MOST_TRAINS, goal])
        if when >= NEVER:
            continue
        k = int(np.argmax(arrive[:, goal] == when))
        score = (when - int(start), k, int(bus[k, goal]))
        if best is not None and score >= best:
            continue
        best, legs, stop = score, [], goal
        while k > 0:
            last, first = came[k, stop]
            on, off = net.links[first], net.links[last]
            legs.insert(0, Leg(int(on[TRAIN]), int(on[FROM]), int(on[LEAVE]), int(off[TO]), int(off[ARRIVE])))
            stop = int(on[FROM])
            k -= 1
    return legs
