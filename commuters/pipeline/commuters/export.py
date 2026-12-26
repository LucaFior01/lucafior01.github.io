"""Finds the areas for every step of the slider and writes what the page loads.

    uv run python -m commuters.export

Takes a few minutes, nearly all of it for the altered runs. Needs data/towns.topo.json,
which `python -m commuters.outlines` makes.
"""

import json
import os
from concurrent.futures import ProcessPoolExecutor

import numpy as np

from commuters.areas import (
    Flows,
    Ints,
    colours,
    join,
    main_towns,
    near_ties,
    overlap,
    small_islands,
    stay_inside,
    with_main_town,
)
from commuters.sources import DATA, Towns, read_flows, read_towns, shared_borders

# An area joins another when at least this share of its commuters work there.
STEPS = (0.35, 0.3, 0.25, 0.2, 0.15)
START = 0.25
SMALLEST = 5000  # commuters an area needs to stand on its own
ALTERED_RUNS = 100
STEADY = 0.8  # below this share of altered runs, a town is not steady
COLOURS = 7  # hues the page has for areas
PLACES = 5  # places of work, and of origin, named for each town


def by_size(flows: Flows, area: Ints) -> Ints:
    """Number the areas from the largest."""
    order = np.argsort(-np.bincount(area, flows.residents), kind="stable")
    rank = np.empty_like(order)
    rank[order] = np.arange(len(order))
    return rank[area].astype(np.int64)


def shares_inside(flows: Flows, area: Ints) -> list[float]:
    inside = area[flows.home] == area[flows.work]
    stay = np.bincount(area[flows.home][inside], flows.people[inside], int(area.max()) + 1)
    return [round(float(v), 4) for v in stay / np.bincount(area, flows.residents)]


def main_group(flows: Flows, area: Ints, group: Ints) -> Ints:
    """For each area, the group (province) that most of its commuters live in."""
    table = np.zeros((int(area.max()) + 1, int(group.max()) + 1))
    np.add.at(table, (area, group), flows.residents)
    return table.argmax(axis=1).astype(np.int64)


def places(flows: Flows, one: Ints, other: Ints) -> list[list[int]]:
    """For each town in `one`, the five other towns in `other` it shares most commuters with:
    town, people, town, people..."""
    away = one != other
    here, there, people = one[away], other[away], flows.people[away]
    found: list[list[int]] = [[] for _ in range(flows.towns)]
    for k in np.lexsort((there, -people, here)):
        if len(found[here[k]]) < 2 * PLACES:
            found[here[k]] += [int(there[k]), int(people[k])]
    return found


def build(
    towns: Towns, flows: Flows, borders: list[tuple[int, int]], fitted: dict[float, tuple[Ints, float]]
) -> dict[str, object]:
    """`fitted`: for each threshold, the areas and the share of towns that are not steady."""
    codes = sorted(towns.provinces)
    province = np.array([codes.index(code[:3]) for code in towns.codes])
    same = flows.home == flows.work
    steps = []
    hue_of_town: dict[int, int] = {}  # so an area keeps its colour from step to step
    for threshold, (found, unsteady) in sorted(fitted.items(), key=lambda item: abs(item[0] - START)):
        area = by_size(flows, found)
        main = main_towns(flows, area)
        hues = colours(
            area,
            borders,
            {a: hue_of_town[int(t)] for a, t in enumerate(main) if int(t) in hue_of_town},
            COLOURS,
        )
        for a, town in enumerate(main):
            hue_of_town.setdefault(int(town), hues[a])
        home_province = main_group(flows, area, province)
        moved = home_province[area] != province
        steps.append(
            {
                "threshold": threshold,
                "inside": round(stay_inside(flows, area), 4),
                "moved": [
                    round(float(moved.mean()), 4),
                    round(float(flows.residents[moved].sum() / flows.total), 4),
                ],
                "likeIstat": round(overlap(flows.residents, area, towns.istat_area), 4),
                "unsteady": round(unsteady, 4),
                "area": area.tolist(),
                "main": main.tolist(),
                "colour": [hues[a] for a in range(len(main))],
                "province": home_province.tolist(),
                "areaInside": shares_inside(flows, area),
                "ties": [
                    [town, other, int(own), int(rival)]
                    for town, other, own, rival in near_ties(flows, area, main)
                ],
            }
        )
    return {
        "provinces": [[code, towns.provinces[code]] for code in codes],
        "provinceInside": shares_inside(flows, province),
        "allProvincesInside": round(stay_inside(flows, province), 4),
        "istat": towns.istat_area.tolist(),
        "istatNames": towns.istat_names,
        "allIstatInside": round(stay_inside(flows, towns.istat_area), 4),
        "commuters": flows.residents.astype(int).tolist(),
        "jobs": np.bincount(flows.work, flows.people, flows.towns).astype(int).tolist(),
        "stay": np.bincount(flows.home[same], flows.people[same], flows.towns).astype(int).tolist(),
        "to": places(flows, flows.home, flows.work),
        "from": places(flows, flows.work, flows.home),
        "steps": sorted(steps, key=lambda s: -float(str(s["threshold"]))),
    }


def altered(job: tuple[Flows, set[int], int]) -> list[Ints]:
    flows, alone, seed = job
    return join(flows.altered(seed), STEPS, SMALLEST, alone)


def main() -> None:
    towns = read_towns()
    flows = read_flows(towns.codes)
    borders = shared_borders(json.loads((DATA / "towns.topo.json").read_text()))
    alone = small_islands(flows, borders, SMALLEST)
    areas = join(flows, STEPS, SMALLEST, alone)
    with ProcessPoolExecutor(os.cpu_count()) as pool:
        runs = list(pool.map(altered, [(flows, alone, 1000 + seed) for seed in range(ALTERED_RUNS)]))
    fitted = {}
    for k, threshold in enumerate(STEPS):
        steady = with_main_town(areas[k], main_towns(flows, areas[k]), [run[k] for run in runs])
        fitted[threshold] = (areas[k], float((steady < STEADY).mean()))
    page = build(towns, flows, borders, fitted)
    (DATA / "towns.json").write_text(json.dumps(page, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
