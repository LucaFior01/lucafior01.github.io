"""The method: groups of towns that hold more trips than their size alone predicts.

Nothing here knows about provinces, regions or distance. Only trips go in.
"""

from collections.abc import Sequence
from dataclasses import dataclass

import igraph as ig
import leidenalg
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


def group(flows: Flows, fineness: float, seed: int, rounds: int = 2) -> Ints:
    """Leiden algorithm on modularity. A higher `fineness` gives more, smaller areas."""
    some = flows.people > 0
    edges = np.column_stack([flows.home[some], flows.work[some]])
    graph = ig.Graph(n=flows.towns, edges=edges, directed=True)
    found = leidenalg.find_partition(
        graph,
        leidenalg.RBConfigurationVertexPartition,
        weights=flows.people[some],
        resolution_parameter=fineness,
        seed=seed,
        n_iterations=rounds,
    )
    return np.asarray(found.membership, dtype=np.int64)


def score(flows: Flows, area: Ints, fineness: float) -> float:
    """What `group` tries to raise: trips kept inside, less those expected from size alone."""
    areas = int(area.max()) + 1
    leaving = np.bincount(area[flows.home], flows.people, areas)
    arriving = np.bincount(area[flows.work], flows.people, areas)
    return stay_inside(flows, area) - fineness * float(leaving @ arriving) / flows.total**2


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


def small_islands(
    flows: Flows, area: Ints, borders: Sequence[tuple[int, int]], under: float = 5000
) -> set[int]:
    """Areas with the sea all round and few commuters. They have nobody to be grouped with."""
    connected = {int(a) for i, j in borders if area[i] != area[j] for a in (area[i], area[j])}
    people = np.bincount(area, flows.residents)
    return {a for a in range(len(people)) if a not in connected and people[a] < under}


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
