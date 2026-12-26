"""The method: small areas join the one that most of their commuters go to.

Nothing here knows about provinces, regions or distance. Only trips go in, and
the borders are used to leave small islands alone.
"""

import heapq
from collections.abc import Collection, Sequence
from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

Ints = NDArray[np.int64]
Floats = NDArray[np.float64]


@dataclass(frozen=True)
class Flows:
    """People who live in town `home[k]` and work in town `work[k]`. Towns are numbered from 0."""

    towns: int
    home: Ints
    work: Ints
    people: Floats

    @property
    def total(self) -> float:
        return float(self.people.sum())

    @property
    def residents(self) -> Floats:
        """Commuters living in each town, including those who work there."""
        return np.bincount(self.home, self.people, self.towns)

    def altered(self, seed: int) -> "Flows":
        """The same flows, each redrawn at random around its size (a Poisson draw)."""
        people = np.random.default_rng(seed).poisson(self.people).astype(np.float64)
        return Flows(self.towns, self.home, self.work, people)


def join(
    flows: Flows, thresholds: Sequence[float], smallest: float, alone: Collection[int] = ()
) -> list[Ints]:
    """The areas at each threshold, from the highest.

    Every town starts as its own area. The area sending the largest share of its
    commuters to one other area joins it, shares are worked out again, and so on.
    At a threshold of 0.25 this stops when no area sends 25% or more to any other.
    An area with fewer than `smallest` commuters is no centre of its own: it joins
    the area it sends most to whatever the share, unless its main town is in `alone`.

    Shares are those of the whole area. If A joins B, A follows B elsewhere only
    when enough of A's and B's commuters together go there. Lower thresholds
    continue from higher ones, so areas join but no town ever changes side.
    """
    if list(thresholds) != sorted(thresholds, reverse=True):
        raise ValueError("Thresholds must go from the highest")
    people = flows.residents
    to: list[dict[int, float]] = [{} for _ in range(flows.towns)]  # commuters from an area to each other
    sources: list[set[int]] = [set() for _ in range(flows.towns)]
    for home, work, count in zip(
        flows.home.tolist(), flows.work.tolist(), flows.people.tolist(), strict=True
    ):
        if home != work and count > 0:
            to[home][work] = to[home].get(work, 0) + count
            sources[work].add(home)
    area = np.arange(flows.towns)
    members = [[town] for town in range(flows.towns)]
    version = [0] * flows.towns  # entries of the queue made before an area's last change are skipped
    queue: list[tuple[bool, float, int, int, int]] = []

    def propose(a: int) -> None:
        version[a] += 1
        if to[a]:
            b = max(to[a], key=lambda b: (to[a][b], -b))
            centre = people[a] >= smallest or a in alone
            heapq.heappush(queue, (centre, -to[a][b] / people[a], a, b, version[a]))

    for town in range(flows.towns):
        propose(town)
    found: list[Ints] = []
    while queue and len(found) < len(thresholds):
        centre, share, a, b, made = queue[0]
        if made != version[a]:
            heapq.heappop(queue)
            continue
        if centre and -share < thresholds[len(found)]:
            found.append(np.unique(area, return_inverse=True)[1].astype(np.int64))
            continue
        heapq.heappop(queue)
        version[a] += 1
        area[members[a]] = b
        members[b] += members[a]
        people[b] += people[a]
        changed = {b}
        for c, count in to[a].items():
            sources[c].discard(a)
            if c != b:
                to[b][c] = to[b].get(c, 0) + count
                sources[c].add(b)
        for c in sources[a]:
            count = to[c].pop(a)
            if c != b:
                to[c][b] = to[c].get(b, 0) + count
                sources[b].add(c)
                changed.add(c)
        to[a], sources[a] = {}, set()
        for c in changed:
            propose(c)
    last = np.unique(area, return_inverse=True)[1].astype(np.int64)
    return found + [last] * (len(thresholds) - len(found))


def near_ties(flows: Flows, area: Ints, main: Ints, near: float = 0.8) -> list[tuple[int, int, float, float]]:
    """Towns almost as tied to another area as to their own.

    Counts the commuters who leave the town: (town, other area, to the rest of its
    own area, to the other area). An area's main town is never one of them.
    """
    away = flows.home != flows.work
    pull = np.zeros((flows.towns, int(area.max()) + 1))
    np.add.at(pull, (flows.home[away], area[flows.work[away]]), flows.people[away])
    towns = np.arange(flows.towns)
    own = pull[towns, area].copy()
    pull[towns, area] = 0
    other = pull.argmax(axis=1)
    rival = pull[towns, other]
    tied = (rival > 0) & (rival >= near * own) & (main[area] != towns)
    return [(int(t), int(other[t]), float(own[t]), float(rival[t])) for t in np.flatnonzero(tied)]


def stay_inside(flows: Flows, area: Ints) -> float:
    """Share of commuters who live and work in the same area."""
    return float(flows.people[area[flows.home] == area[flows.work]].sum()) / flows.total


def main_towns(flows: Flows, area: Ints) -> Ints:
    """For each area, the town where most people work."""
    jobs = np.bincount(flows.work, flows.people, flows.towns)
    order = np.lexsort((np.arange(flows.towns), -jobs))
    main = np.full(int(area.max()) + 1, -1, dtype=np.int64)
    for town in order:
        if main[area[town]] < 0:
            main[area[town]] = town
    return main


def with_main_town(area: Ints, main: Ints, runs: Sequence[Ints]) -> Floats:
    """For each town, the share of other runs that put it with its area's main town."""
    mate = main[area]
    return np.mean([run == run[mate] for run in runs], axis=0, dtype=np.float64)


def overlap(people: Floats, one: Ints, other: Ints) -> float:
    """Share of people living where two maps match: in the common part of two areas
    that are each other's best match."""
    table = np.zeros((int(one.max()) + 1, int(other.max()) + 1))
    np.add.at(table, (one, other), people)
    best = table.argmax(axis=1)
    mutual = table.argmax(axis=0)[best] == np.arange(len(best))
    return float(table.max(axis=1)[mutual].sum() / people.sum())


def small_islands(flows: Flows, borders: Sequence[tuple[int, int]], under: float) -> set[int]:
    """Towns on land with the sea all round and few commuters in all."""
    land = list(range(flows.towns))

    def root(town: int) -> int:
        while land[town] != town:
            land[town] = land[land[town]]
            town = land[town]
        return town

    for i, j in borders:
        land[root(i)] = root(j)
    roots = np.array([root(town) for town in range(flows.towns)])
    people = np.bincount(roots, flows.residents, flows.towns)
    return {int(town) for town in np.flatnonzero(people[roots] < under)}


def colours(
    area: Ints, borders: Sequence[tuple[int, int]], wanted: dict[int, int], count: int
) -> dict[int, int]:
    """A colour for each area, never the same as a neighbour's, keeping `wanted` where it can."""
    near: dict[int, set[int]] = {int(a): set() for a in np.unique(area)}
    for i, j in borders:
        a, b = int(area[i]), int(area[j])
        if a != b:
            near[a].add(b)
            near[b].add(a)
    given: dict[int, int] = {}
    # Fewest free colours first, then most neighbours (Brelaz 1979).
    while len(given) < len(near):
        left = [a for a in near if a not in given]
        used = {a: {given[b] for b in near[a] if b in given} for a in left}
        a = max(left, key=lambda a: (len(used[a]), len(near[a]), -a))
        free = [c for c in range(count) if c not in used[a]]
        if not free:
            raise ValueError(f"{count} colours are not enough")
        tally = [sum(1 for v in given.values() if v == c) for c in range(count)]
        given[a] = wanted[a] if wanted.get(a) in free else min(free, key=lambda c: (tally[c], c))
    return given
