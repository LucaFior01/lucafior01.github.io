"""Finds the areas for every step of the slider, and how steady they are.

    uv run python -m commuters.fit

Takes about a quarter of an hour on four cores, and keeps its results in raw/fit.npz.
"""

import json
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from commuters.areas import Flows, Ints, group, main_towns, score, small_islands, with_main_town
from commuters.sources import DATA, RAW, read_flows, read_towns, shared_borders, write_outlines

# How many areas each step of the slider shows, small islands aside. 107 is the
# number of provinces, 515 the number of ISTAT's own commuter areas.
STEPS = (40, 60, 80, 107, 150, 200, 300, 515)
TRIES = 24  # starts per step. The best-scoring one is shown.
ALTERED_RUNS = 100

flows: Flows
borders: list[tuple[int, int]]


def setup() -> None:
    global flows, borders
    towns = read_towns()
    flows = read_flows(towns.codes)
    borders = shared_borders(json.loads((DATA / "towns.topo.json").read_text()))


def count(area: Ints) -> int:
    return int(area.max()) + 1 - len(small_islands(flows, area, borders))


def counted(job: tuple[float, int]) -> tuple[int, Ints]:
    area = group(flows, *job)
    return count(area), area


def altered(job: tuple[float, int]) -> Ints:
    fineness, seed = job
    return group(flows.altered(seed), fineness, seed)


def fit(pool: ProcessPoolExecutor, step: int) -> tuple[float, Ints]:
    """The best-scoring areas among those with exactly `step` of them."""
    low, high = 0.2, 400.0
    for _ in range(12):  # halve the range of fineness until it gives about the right number
        fineness = float(np.sqrt(low * high))
        middle = float(np.median([n for n, _ in pool.map(counted, [(fineness, seed) for seed in range(4)])]))
        if middle == step:
            break
        low, high = (fineness, high) if middle < step else (low, fineness)
    found: list[Ints] = []
    first = 0
    while not found and first < 10 * TRIES:
        seeds = range(first, first + TRIES)
        found = [area for n, area in pool.map(counted, [(fineness, s) for s in seeds]) if n == step]
        first += TRIES
    if not found:
        raise ValueError(f"No run gave exactly {step} areas")
    best = max(found, key=lambda area: score(flows, area, fineness))
    print(f"{step}: fineness {fineness:.3f}, {len(found)} of {first} runs with that number", flush=True)
    return fineness, best


def main() -> None:
    towns = read_towns()
    write_outlines(dict(zip(towns.codes, towns.names, strict=True)))
    setup()
    kept: dict[str, np.ndarray[tuple[int, ...], np.dtype[np.float64 | np.int64]]] = {}
    with ProcessPoolExecutor(os.cpu_count(), initializer=setup) as pool:
        for step in STEPS:
            fineness, area = fit(pool, step)
            runs = list(pool.map(altered, [(fineness, 1000 + seed) for seed in range(ALTERED_RUNS)]))
            steady = with_main_town(area, main_towns(flows, area), runs)
            print(f"  unsteady towns: {(steady < 0.8).mean():.1%}", flush=True)
            kept |= {f"area{step}": area, f"steady{step}": steady, f"fineness{step}": np.array(fineness)}
            np.savez_compressed(RAW / "fit.npz", **kept)  # type: ignore[arg-type]


if __name__ == "__main__":
    main()
