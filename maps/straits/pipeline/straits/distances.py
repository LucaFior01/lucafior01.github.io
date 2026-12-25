"""Check the lengths of our routes against published ones: python -m straits.distances"""

from __future__ import annotations

from statistics import median

from straits.build import RAW
from straits.cerdi import read_distances, read_ports
from straits.lanes import Lanes, Point, Router, distance_km, load_lanes
from straits.ports import nearest_node

PLACES: dict[str, Point] = {
    "Anchorage": (-149.9, 61.2), "Auckland": (174.8, -36.8), "Baltimore": (-76.5, 39.25), "Beaumont": (-94.0, 30.0),
    "Boston": (-71.0, 42.35), "Calcutta": (88.1, 22.2), "Cape Town": (18.4, -33.9), "Galveston": (-94.75, 29.33),
    "Gibraltar": (-5.35, 36.1), "Hobart": (147.4, -42.9), "Hong Kong": (114.15, 22.3), "Key West": (-81.8, 24.5),
    "Lisbon": (-9.15, 38.7), "Liverpool": (-3.05, 53.45), "London": (0.5, 51.5), "Montreal": (-73.55, 45.5),
    "Mumbai": (72.85, 18.95), "New York": (-74.02, 40.65), "Panama, Pacific side": (-79.55, 8.9), "Port Said": (32.35, 31.3),
    "Portland, Maine": (-70.2, 43.65),
    "San Francisco": (-122.45, 37.8), "Seattle": (-122.35, 47.6), "Shanghai": (121.6, 31.4),
    "Singapore": (103.8, 1.25), "Southampton": (-1.3, 50.8), "Sydney": (151.25, -33.85), "Yokohama": (139.7, 35.4),
}  # fmt: skip

# Nautical miles, from Chambers's gazetteer (long routes) and NOAA's "Distances Between United States Ports".
# London to Hobart is the way round the Cape, so Suez is closed for it.
PUBLISHED: list[tuple[str, str, int, tuple[str, ...]]] = [
    ("London", "Hong Kong", 10154, ()),
    ("London", "Shanghai", 11024, ()),
    ("London", "Singapore", 8717, ()),
    ("London", "Sydney", 12500, ()),
    ("London", "Calcutta", 8438, ()),
    ("London", "Mumbai", 6629, ()),
    ("London", "Hobart", 11951, ("suez",)),
    ("London", "Cape Town", 6291, ()),
    ("London", "Port Said", 3570, ()),
    ("Gibraltar", "Port Said", 2271, ()),
    ("Southampton", "Cape Town", 5979, ()),
    ("San Francisco", "Yokohama", 4750, ()),
    ("San Francisco", "Auckland", 5900, ()),
    ("New York", "Liverpool", 2980, ()),
    ("Montreal", "Key West", 2479, ()),
    ("Boston", "Panama, Pacific side", 2195, ()),
    ("New York", "Panama, Pacific side", 2018, ()),
    ("Panama, Pacific side", "San Francisco", 3270, ()),
    ("Boston", "San Francisco", 5465, ()),
    ("Portland, Maine", "New York", 426, ()),
    ("Boston", "Baltimore", 694, ()),
    ("Key West", "Galveston", 775, ()),
    ("Beaumont", "Lisbon", 4557, ()),
    ("Seattle", "Anchorage", 1428, ()),
]  # fmt: skip


def named_routes(lanes: Lanes) -> list[tuple[str, str, int, float]]:
    """For each published route: its ends, its length, and how far ours is off."""
    rows = []
    for a, b, miles, closed in PUBLISHED:
        ends = [nearest_node(lanes, PLACES[name]) for name in (a, b)]
        ours = Router(lanes, closed).from_node(ends[0])[ends[1]]
        ours += sum(distance_km(lanes.nodes[node], PLACES[name]) for node, name in zip(ends, (a, b), strict=True))
        rows.append((a, b, miles, ours / 1.852 / miles - 1))
    return rows


def country_pairs(lanes: Lanes) -> list[float]:
    """Our length over CERDI's, for every two countries with one port each and more than 1,000 km apart."""
    ports = {code: own[0] for code, own in read_ports(RAW / "cerdi" / "used_ports.dbf").items() if len(own) == 1}
    node = {code: nearest_node(lanes, place) for code, place in ports.items()}
    gap = {code: distance_km(lanes.nodes[node[code]], place) for code, place in ports.items()}
    router = Router(lanes)
    away = {code: router.from_node(node[code]) for code in ports}
    return [
        (away[a][node[b]] + gap[a] + gap[b]) / km
        for a, b, km in read_distances(RAW / "CERDI-seadistance_V1.1.xlsx")
        if a in ports and b in ports and a < b and km > 1000
    ]


def main() -> None:
    lanes = load_lanes()
    routes = named_routes(lanes)
    for a, b, miles, off in routes:
        print(f"{a} to {b}: {miles} miles, ours {off:+.1%}")
    print(f"Within 5%: {sum(abs(off) <= 0.05 for *_, off in routes)} of {len(routes)}")
    ratios = country_pairs(lanes)
    near = [sum(abs(r - 1) <= limit for r in ratios) / len(ratios) for limit in (0.05, 0.1)]
    print(f"CERDI: {len(ratios)} pairs, median {median(ratios):.3f}, within 5% {near[0]:.0%}, within 10% {near[1]:.0%}")


if __name__ == "__main__":
    main()
