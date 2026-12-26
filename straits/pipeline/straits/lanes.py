"""The sea lanes as a graph, with the passages that can be closed.

The lines come from the searoute package: Oak Ridge National Laboratory's
Global Shipping Lane Network (2000), extended by Eurostat and by the package's
author. Here they are cleaned, the Arctic routes are taken out, and every edge
that crosses a passage is marked.
"""

from __future__ import annotations

import heapq
from dataclasses import dataclass
from math import asin, cos, radians, sin, sqrt

EARTH_KM = 6371.0088
Point = tuple[float, float]  # longitude, latitude


@dataclass(frozen=True)
class Passage:
    """A passage is closed by a line across the water: no ship may cross it."""

    id: str
    place: Point  # where its marker is drawn
    gates: tuple[tuple[Point, Point], ...]


PASSAGES = (
    Passage("suez", (32.4, 30.4), (((32.0, 30.3), (33.0, 30.3)),)),
    Passage("bab-el-mandeb", (43.35, 12.6), (((42.6, 12.6), (44.0, 12.6)),)),
    Passage("hormuz", (56.5, 26.55), (((56.5, 25.9), (56.5, 27.4)),)),
    Passage("malacca", (101.3, 2.6), (((102.6, 0.5), (102.6, 2.8)),)),
    Passage("sunda", (105.75, -5.95), (((105.0, -6.1), (106.0, -6.1)),)),
    Passage("lombok", (115.75, -8.6), (((115.3, -8.6), (116.2, -8.6)),)),
    Passage("panama", (-79.75, 9.1), (((-80.2, 9.15), (-79.4, 9.15)),)),
    Passage("gibraltar", (-5.6, 35.95), (((-5.6, 35.6), (-5.6, 36.3)),)),
    # The Bosporus and the Dardanelles: ports on the Sea of Marmara lie between the two.
    Passage("turkish", (29.05, 41.1), (((28.8, 41.1), (29.4, 41.1)), ((26.0, 40.2), (26.8, 40.2)))),
    # The Belts and the Sound. The lanes leave out the Kiel Canal, so it counts as closed with them.
    Passage("danish", (11.0, 55.4), (((9.5, 55.4), (13.3, 55.4)),)),
    Passage("taiwan", (119.6, 24.5), (((117.5, 24.5), (121.2, 24.5)),)),
    Passage("dover", (1.45, 51.0), (((1.5, 50.4), (1.5, 51.4)),)),
)


@dataclass
class Lanes:
    nodes: list[Point]
    edges: list[tuple[int, int]]
    passages: dict[str, list[int]]  # passage -> the edges that cross it


def distance_km(a: Point, b: Point) -> float:
    """Great-circle distance."""
    (lon1, lat1), (lon2, lat2) = a, b
    half = sin(radians(lat2 - lat1) / 2) ** 2
    half += cos(radians(lat1)) * cos(radians(lat2)) * sin(radians(lon2 - lon1) / 2) ** 2
    return 2 * EARTH_KM * asin(min(1.0, sqrt(half)))


def crosses(a: Point, b: Point, gate: tuple[Point, Point]) -> bool:
    """Whether the straight line between two points crosses a gate. Never true across the date line."""
    if abs(a[0] - b[0]) > 180:
        return False
    c, d = gate

    def side(p: Point, q: Point, r: Point) -> float:
        return (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])

    return side(a, b, c) * side(a, b, d) <= 0 and side(c, d, a) * side(c, d, b) <= 0


def _arctic(a: Point, b: Point) -> bool:
    """The Northern Sea Route and the Northwest Passage, and a stretch of the date line drawn over Siberia."""
    if a[0] == b[0] == -180 and max(a[1], b[1]) > 62:
        return True
    return all(lat > 66 and (lon > 60 or lon < -62) for lon, lat in (a, b))


def clean(edges: list[tuple[Point, Point]], arctic_names: set[tuple[Point, Point]]) -> Lanes:
    """One node per place, no Arctic, and only the part of the network that is connected."""

    def place(p: Point) -> Point:
        lon = (p[0] + 180) % 360 - 180
        return (round(lon, 3) + 0.0, round(p[1], 3) + 0.0)

    kept: set[tuple[Point, Point]] = set()
    for a, b in edges:
        p, q = place(a), place(b)
        if p == q or _arctic(p, q) or (a, b) in arctic_names:
            continue
        kept.add((min(p, q), max(p, q)))
    neighbours: dict[Point, list[Point]] = {}
    for p, q in kept:
        neighbours.setdefault(p, []).append(q)
        neighbours.setdefault(q, []).append(p)
    largest: set[Point] = set()
    seen: set[Point] = set()
    for start in neighbours:
        if start in seen:
            continue
        part, todo = {start}, [start]
        while todo:
            for q in neighbours[todo.pop()]:
                if q not in part:
                    part.add(q)
                    todo.append(q)
        seen |= part
        if len(part) > len(largest):
            largest = part
    nodes = sorted(largest)
    index = {p: k for k, p in enumerate(nodes)}
    pairs = sorted((index[p], index[q]) for p, q in kept if p in index)
    crossing = {
        passage.id: [k for k, (u, v) in enumerate(pairs) if any(crosses(nodes[u], nodes[v], gate) for gate in passage.gates)]
        for passage in PASSAGES
    }
    return Lanes(nodes, pairs, crossing)


def load_lanes() -> Lanes:
    from searoute.data.marnet_dict import edge_list

    skipped = {"northwest", "bering", "don-volga"}
    edges: list[tuple[Point, Point]] = []
    named: set[tuple[Point, Point]] = set()
    for a, neighbours in edge_list.items():
        for b, data in neighbours.items():
            edge = ((float(a[0]), float(a[1])), (float(b[0]), float(b[1])))
            edges.append(edge)
            if data.get("passage") in skipped:
                named.add(edge)
    return clean(edges, named)


class Router:
    """Shortest routes over the lanes, with some passages closed."""

    def __init__(self, lanes: Lanes, closed: tuple[str, ...] = ()) -> None:
        blocked = {edge for name in closed for edge in lanes.passages[name]}
        self.near: list[list[tuple[int, float]]] = [[] for _ in lanes.nodes]
        for k, (u, v) in enumerate(lanes.edges):
            if k in blocked:
                continue
            length = distance_km(lanes.nodes[u], lanes.nodes[v])
            self.near[u].append((v, length))
            self.near[v].append((u, length))

    def from_node(self, source: int) -> list[float]:
        """Kilometres from one node to every other. Infinity: no route."""
        best = [float("inf")] * len(self.near)
        best[source] = 0.0
        queue = [(0.0, source)]
        while queue:
            so_far, node = heapq.heappop(queue)
            if so_far > best[node]:
                continue
            for other, length in self.near[node]:
                if (total := so_far + length) < best[other]:
                    best[other] = total
                    heapq.heappush(queue, (total, other))
        return best
