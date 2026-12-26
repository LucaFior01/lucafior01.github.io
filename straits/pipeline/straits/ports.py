"""Where each country's sea trade is loaded and landed."""

from __future__ import annotations

import csv
import json
import re
import unicodedata
from collections import defaultdict
from collections.abc import Iterable
from dataclasses import dataclass
from pathlib import Path

from straits.lanes import Lanes, Point, Router, distance_km

# Large ports the World Port Index spells otherwise, leaves out or puts in the wrong place.
CORRECTED: dict[tuple[str, str], Point] = {
    ("AUS", "Haypoint"): (149.3, -21.3),
    ("CHN", "Bohai Bay"): (118.5, 38.7),
    ("CHN", "Gourd Shanzui"): (121.0, 40.7),
    ("CHN", "Lanqiao Port"): (119.4, 35.1),
    ("CHN", "Qingdao Port"): (120.3, 36.0),
    ("CHN", "Shougang Jingtang"): (119.0, 39.2),
    ("CHN", "Yiantian"): (114.3, 22.6),
    ("COL", "Puerto Nuevo"): (-74.2, 11.0),
    ("COL", "Santa Maria"): (-74.2, 11.2),
    ("EST", "Muuga-Port of Talinn"): (25.0, 59.5),
    ("GBR", "Felixstow"): (1.3, 51.9),
    ("GRC", "Oil terminal Agioi"): (23.1, 37.9),
    ("IND", "Krishnapatnam Port"): (80.1, 14.3),
    ("IRN", "Bamdar-E Shahid Reajie"): (56.1, 27.1),
    ("MYS", "Lumut"): (100.6, 4.2),
    ("PRT", "Porto De Leizoes"): (-8.7, 41.2),
    ("SAU", "Damman"): (50.2, 26.5),
    ("USA", "New York-New Jersey"): (-74.1, 40.7),
    ("USA", "Philadelphia"): (-75.1, 39.9),
    ("USA", "South Louisiana"): (-90.5, 30.1),
}

# A country's ports closer than this by sea are treated as one coast, unless a passage lies between them.
COAST_KM = 700.0


@dataclass(frozen=True)
class Port:
    country: str
    name: str
    place: Point
    out: float  # value of exports
    into: float  # value of imports


@dataclass(frozen=True)
class Coast:
    country: str
    name: str  # its largest port
    node: int  # on the lanes
    out: float  # share of the country's exports by sea
    into: float


def plain(name: str) -> str:
    """A name without accents, brackets, punctuation or capitals, to compare spellings."""
    text = unicodedata.normalize("NFKD", re.sub(r"\(.*?\)", " ", name)).encode("ascii", "ignore").decode()
    return " ".join(re.sub(r"[^a-z0-9]+", " ", text.lower()).split())


def sum_ports(path: Path, year: str) -> dict[tuple[str, str], float]:
    """Value handled by each port in one year, from the daily file."""
    total: dict[tuple[str, str], float] = defaultdict(float)
    with path.open(newline="") as file:
        rows = csv.reader(file)
        header = next(rows)
        value = next(k for k, name in enumerate(header) if name in ("Import_value", "Export_value"))
        day, port, code = header.index("date-entry"), header.index("port-name"), header.index("GID_0")
        for row in rows:
            if row[day].startswith(year) and row[value]:
                total[row[code], row[port]] += float(row[value])
    return dict(total)


def nearest_node(lanes: Lanes, place: Point, allowed: Iterable[int] | None = None) -> int:
    """The lane node closest to a place."""
    nodes = range(len(lanes.nodes)) if allowed is None else allowed
    return min(nodes, key=lambda k: distance_km(lanes.nodes[k], place))


def read_places(wpi: Path) -> dict[str, list[tuple[Point, str]]]:
    """Coordinates and country name of every port in the World Port Index, by plain name."""
    places: dict[str, list[tuple[Point, str]]] = defaultdict(list)
    for port in json.loads(wpi.read_text())["ports"]:
        place = (float(port["longitude"]), float(port["latitude"]))
        for name in {port["wpi_port_name"], port["point_of_interest"]} - {None}:
            places[plain(name)].append((place, port["country"]))
    return dict(places)


def locate(name: str, home: Point, places: dict[str, list[tuple[Point, str]]]) -> Point | None:
    """
    The place of a port: of all ports with its name, the one closest to its country's middle.

    A name may belong to ports in several countries. One farther than 6,000 km
    from the middle is another country's.
    """
    found = [place for place, _ in places.get(plain(name), [])]
    if not found:
        return None
    best = min(found, key=lambda place: distance_km(place, home))
    return best if distance_km(best, home) < 6000 else None


def coasts_of(ports: list[Port], lanes: Lanes, shut: Router) -> list[Coast]:
    """
    Group one country's ports into coasts, the largest port first.

    `shut` has every passage closed, so ports with a passage between them
    never share a coast.
    """
    exports, imports = sum(p.out for p in ports), sum(p.into for p in ports)

    def weight(port: Port) -> float:
        return port.out / (exports or 1) + port.into / (imports or 1)

    groups: list[tuple[Port, int, list[float], list[Port]]] = []
    for port in sorted(ports, key=weight, reverse=True):
        node = nearest_node(lanes, port.place)
        near = [g for g in groups if g[2][node] < COAST_KM]
        if near:
            min(near, key=lambda g: g[2][node])[3].append(port)
        else:
            groups.append((port, node, shut.from_node(node), [port]))
    # Coasts with under 1% of the country's trade both ways are left out, and the rest made up to 100%.
    shares = [
        (first, node, sum(p.out for p in members) / (exports or 1), sum(p.into for p in members) / (imports or 1))
        for first, node, _, members in groups
    ]
    kept = [s for s in shares if s[2] >= 0.01 or s[3] >= 0.01] or shares[:1]
    out, into = sum(s[2] for s in kept), sum(s[3] for s in kept)
    return [
        Coast(first.country, first.name, node, a / out if out else 1 / len(kept), b / into if into else 1 / len(kept))
        for first, node, a, b in kept
    ]
