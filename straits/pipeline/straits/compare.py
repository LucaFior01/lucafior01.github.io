"""
Compare the map's dependence on each passage with Verschuur, Lumma and Hall (2025).

Theirs is the share of a country's trade by sea that passes a strait, from a
model of ports, roads and shipping costs. Ours is the share whose route gets
longer or disappears when the strait closes. The page publishes the result.
"""

from __future__ import annotations

import json

import numpy as np
import polars as pl

from straits.build import DATA, RAW
from straits.lanes import Router, load_lanes

NEAREST_KM = 200.0  # as in model.ts

THEIRS = {
    "suez": "Suez canal",
    "bab-el-mandeb": "Bab el-Mandeb Strait",
    "hormuz": "Strait of Hormuz",
    "malacca": "Malacca Strait",
    "sunda": "Sunda Strait",
    "lombok": "Lombok Strait",
    "panama": "Panama Canal",
    "gibraltar": "Gibraltar Strait",
    "turkish": "Bosporus Strait",
    "danish": "Oresund Strait",
    "taiwan": "Taiwan Strait",
    "dover": "Dover Strait",
}


def ours() -> tuple[list[str], np.ndarray, dict[str, np.ndarray]]:
    """Trade by sea of each country, and the part of it that needs each passage."""
    file = json.loads((DATA / "trade.json").read_text())
    codes: list[str] = file["countries"]
    lanes = load_lanes()
    nodes = [coast[1] for coast in file["coasts"]]
    own = [[k for k, c in enumerate(file["coasts"]) if codes[c[0]] == file["gateways"].get(code, code)] for code in codes]

    def distances(closed: tuple[str, ...]) -> np.ndarray:
        router = Router(lanes, closed)
        trees = {node: np.array(router.from_node(node))[nodes] for node in set(nodes)}
        return np.array([trees[node] for node in nodes])

    before = distances(())
    # Trade between coasts, split as in model.ts: by each coast's share, and less the farther apart they are.
    places: list[tuple[int, int, int, int, float]] = []
    total = np.zeros(len(codes))
    for i, j, value in np.array(file["trade"]).reshape(-1, 3):
        total[i] += value
        total[j] += value
        pairs = [(c, d) for c in own[i] for d in own[j]]
        weights = [file["coasts"][c][2] * file["coasts"][d][3] / max(before[c, d], NEAREST_KM) for c, d in pairs]
        everything = sum(weights)
        places += [(i, j, c, d, value * w / everything) for (c, d), w in zip(pairs, weights, strict=True) if w > 0]
    sender, receiver, start, end = np.array([row[:4] for row in places]).T
    flow = np.array([row[4] for row in places])
    needs = {}
    for passage in THEIRS:
        moved = flow * (distances((passage,)) > before + 1)[start, end]
        needs[passage] = np.bincount(sender, moved, len(codes)) + np.bincount(receiver, moved, len(codes))
        needs[passage + " world"] = np.array([moved.sum() / flow.sum()])
    return codes, total, needs


def main() -> None:
    codes, total, needs = ours()
    tables = [pl.read_csv(RAW / f"country_{way}_dependency.csv") for way in ("export", "import")]
    study = pl.concat(tables).group_by("iso3", "canal").agg(pl.sum("v_canal", "v_sea_predict"))
    rows = {}
    for passage, name in THEIRS.items():
        part = study.filter(pl.col("canal") == name)
        share = {c: v / sea for c, v, sea in part.select("iso3", "v_canal", "v_sea_predict").iter_rows() if sea > 0}
        known = [(k, code) for k, code in enumerate(codes) if code in share and total[k] > 0]
        mine = np.array([needs[passage][k] / total[k] for k, _ in known])
        theirs = np.array([share[code] for _, code in known])
        size = np.array([total[k] for k, _ in known])
        middle = (np.average(mine, weights=size), np.average(theirs, weights=size))
        spread = ((mine - middle[0]) * (theirs - middle[1]) * size).sum()
        spread /= np.sqrt((((mine - middle[0]) ** 2) * size).sum() * (((theirs - middle[1]) ** 2) * size).sum())
        world = float(part["v_canal"].sum()) / float(part["v_sea_predict"].sum())
        rows[passage] = {
            "map": round(float(needs[passage + " world"][0]), 3),
            "study": round(world, 3),
            "correlation": round(float(np.corrcoef(mine, theirs)[0, 1]), 2),
            "weighted": round(float(spread), 2),
        }
        worst = sorted(zip(size * abs(mine - theirs), known, mine, theirs, strict=True), key=lambda r: -r[0])[:5]
        print(passage, rows[passage], [f"{c} {m:.0%}/{t:.0%}" for _, (_, c), m, t in worst])
    (DATA / "comparison.json").write_text(json.dumps(rows, indent=1) + "\n")


if __name__ == "__main__":
    main()
