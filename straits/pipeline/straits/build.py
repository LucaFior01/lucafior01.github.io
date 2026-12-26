"""Make data/lanes.json and data/trade.json from the files in raw/ (see README.md)."""

from __future__ import annotations

import csv
import json
from collections import defaultdict
from dataclasses import dataclass
from math import exp
from pathlib import Path
from typing import Any

import numpy as np

from straits import cerdi
from straits.countries import CLOSED_BORDERS, GATEWAYS
from straits.lanes import PASSAGES, Lanes, Point, Router, distance_km, load_lanes
from straits.ports import CORRECTED, Coast, Port, coasts_of, locate, plain, read_places, sum_ports
from straits.trade import fit_sea_shares, landmasses, read_baci, read_sea_shares

MAP = Path(__file__).parents[2]
RAW, DATA = MAP / "raw", MAP / "data"
WORLD = MAP.parent / "website" / "boundaries" / "world.topo.json"
YEAR = "2019"  # of the port figures
# The log-odds of going by sea fall by this much between neighbours on the same land, and less with distance.
LAND_PULL, LAND_KM = 4.0, 1500.0
UNIT = 10  # trade is written in tens of thousands of dollars


@dataclass
class World:
    middles: dict[str, Point]
    neighbours: dict[str, set[str]]


def read_world(path: Path) -> World:
    """Each country's middle, and the countries it shares a land border with."""
    middles: dict[str, Point] = {}
    owners: dict[int, set[str]] = defaultdict(set)

    def arcs_in(nested: Any) -> list[int]:
        return [nested] if isinstance(nested, int) else [arc for part in nested for arc in arcs_in(part)]

    for shape in json.loads(path.read_text())["objects"]["units"]["geometries"]:
        code = shape["properties"]["code"]
        middles[code] = (shape["properties"]["cx"], shape["properties"]["cy"])
        for arc in arcs_in(shape["arcs"]):
            owners[arc if arc >= 0 else ~arc].add(code)
    neighbours: dict[str, set[str]] = {code: set() for code in middles}
    for pair in owners.values():
        for a in pair:
            neighbours[a] |= {b for b in pair if b != a and frozenset((a, b)) not in CLOSED_BORDERS}
    return World(middles, neighbours)


def read_ports(world: World) -> tuple[dict[str, list[Port]], list[tuple[str, str, float]]]:
    """Every country's ports with their trade, and the ports that could not be placed."""
    out, into = (sum_file(RAW / f"ports_{way}.csv", way) for way in ("export", "import"))
    places = read_places(RAW / "wpi.json")
    ports: dict[str, list[Port]] = defaultdict(list)
    lost: list[tuple[str, str, float]] = []
    for code, name in sorted(set(out) | set(into)):
        traded = (out.get((code, name), 0.0), into.get((code, name), 0.0))
        place = CORRECTED.get((code, name))
        if place is None and code in world.middles:
            place = locate(name, world.middles[code], places)
        if place is None:
            lost.append((code, name, sum(traded)))
        else:
            ports[code].append(Port(code, name, place, *traded))
    # Countries the port figures leave out: the one port CERDI's distance table uses for them.
    for code, own in cerdi.read_ports(RAW / "cerdi" / "used_ports.dbf").items():
        if code in world.middles and code not in ports and code not in GATEWAYS:
            ports[code] = [Port(code, "", own[0], 1.0, 1.0)]
    return dict(ports), lost


def sum_file(path: Path, way: str) -> dict[tuple[str, str], float]:
    """The yearly sums, kept in raw/ because the daily files are 800 MB each."""
    if not path.exists():
        total = sum_ports(RAW / f"daily_port_{way}_sector_weight_value.csv", YEAR)
        with path.open("w", newline="") as file:
            csv.writer(file).writerows([("iso3", "port", "value"), *((*key, v) for key, v in total.items())])
    with path.open(newline="") as file:
        return {(row["iso3"], row["port"]): float(row["value"]) for row in csv.DictReader(file)}


def sea_trade(world: World, codes: list[str]) -> np.ndarray[Any, np.dtype[np.float64]]:
    """Trade by sea between every two countries, in thousand dollars: exporters in rows."""
    index = {code: k for k, code in enumerate(codes)}
    value = np.zeros((len(codes), len(codes)))
    for (i, j), v in read_baci(RAW / "BACI_HS22_Y2024_V202601.csv", RAW / "country_codes_V202601.csv").items():
        if i in index and j in index:
            value[index[i], index[j]] = v
    exports, imports = (read_sea_shares(RAW / f"country_{way}_dependency.csv") for way in ("export", "import"))
    mass = landmasses(world.neighbours)
    land = np.array(
        [
            [
                -LAND_PULL * exp(-distance_km(world.middles[a], world.middles[b]) / LAND_KM) if mass[a] == mass[b] else 0
                for b in codes
            ]
            for a in codes
        ]
    )
    nan = float("nan")
    share = fit_sea_shares(
        value,
        np.array([exports.get(code, nan) for code in codes]),
        np.array([imports.get(code, nan) for code in codes]),
        land,
    )
    return np.asarray(value * share)


def write_lanes(lanes: Lanes) -> None:
    file = {
        "nodes": [x for place in lanes.nodes for x in place],
        "edges": [node for edge in lanes.edges for node in edge],
        "passages": [{"id": p.id, "place": p.place, "edges": lanes.passages[p.id]} for p in PASSAGES],
    }
    (DATA / "lanes.json").write_text(json.dumps(file, separators=(",", ":")) + "\n")


def coasts(world: World, lanes: Lanes) -> tuple[dict[str, list[Coast]], list[tuple[str, str, float]]]:
    ports, lost = read_ports(world)
    shut = Router(lanes, tuple(p.id for p in PASSAGES))
    return {code: coasts_of(own, lanes, shut) for code, own in sorted(ports.items()) if code not in GATEWAYS}, lost


def main() -> None:
    DATA.mkdir(exist_ok=True)
    world, lanes = read_world(WORLD), load_lanes()
    write_lanes(lanes)
    by_country, lost = coasts(world, lanes)
    codes = sorted(set(by_country) | {code for code, port in GATEWAYS.items() if port in by_country})
    trade = np.rint(sea_trade(world, codes) / UNIT).astype(int)
    rows, columns = np.nonzero(trade)
    file = {
        "countries": codes,
        "gateways": {code: GATEWAYS[code] for code in codes if code in GATEWAYS},
        "coasts": [
            [codes.index(c.country), c.node, round(c.out, 3), round(c.into, 3)] for own in by_country.values() for c in own
        ],
        "trade": [int(x) for i, j in zip(rows, columns, strict=True) for x in (i, j, trade[i, j])],
    }
    (DATA / "trade.json").write_text(json.dumps(file, separators=(",", ":")) + "\n")
    print(f"{len(codes)} countries, {len(file['coasts'])} coasts, {len(rows)} flows")
    missing = sorted(lost, key=lambda row: -row[2])
    print(f"Ports not placed: {len(missing)}, the largest: {[plain(name) for _, name, _ in missing[:15]]}")


if __name__ == "__main__":
    main()
