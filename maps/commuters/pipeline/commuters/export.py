"""Writes what the page loads, data/towns.json, from the areas in raw/fit.npz.

uv run python -m commuters.export
"""

import json

import numpy as np

from commuters.areas import Flows, Ints, colours, main_towns, overlap, stay_inside
from commuters.fit import STEPS
from commuters.sources import DATA, RAW, Towns, read_flows, read_towns, shared_borders

COLOURS = 7  # hues the page has for areas
STEADY = 0.8  # below this share of altered runs, a town is marked as uncertain
PLACES = 5  # places of work named for each town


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


def places_of_work(flows: Flows) -> list[list[int]]:
    """For each town, up to five other towns most people go to: town, people, town, people..."""
    away = flows.home != flows.work
    home, work, people = flows.home[away], flows.work[away], flows.people[away]
    places: list[list[int]] = [[] for _ in range(flows.towns)]
    for k in np.lexsort((work, -people, home)):
        if len(places[home[k]]) < 2 * PLACES:
            places[home[k]] += [int(work[k]), int(people[k])]
    return places


def build(
    towns: Towns, flows: Flows, borders: list[tuple[int, int]], fitted: dict[int, tuple[Ints, Ints]]
) -> dict[str, object]:
    codes = sorted(towns.provinces)
    province = np.array([codes.index(code[:3]) for code in towns.codes])
    same = flows.home == flows.work
    steps = []
    hue_of_town: dict[int, int] = {}  # so an area keeps its colour from step to step
    for step, (found, uncertain) in sorted(fitted.items(), key=lambda item: abs(item[0] - 107)):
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
                "count": step,
                "inside": round(stay_inside(flows, area), 4),
                "moved": [
                    round(float(moved.mean()), 4),
                    round(float(flows.residents[moved].sum() / flows.total), 4),
                ],
                "likeIstat": round(overlap(flows.residents, area, towns.istat_area), 4),
                "area": area.tolist(),
                "main": main.tolist(),
                "colour": [hues[a] for a in range(len(main))],
                "province": home_province.tolist(),
                "areaInside": shares_inside(flows, area),
                "uncertain": np.flatnonzero(uncertain).tolist(),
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
        "to": places_of_work(flows),
        "steps": sorted(steps, key=lambda s: int(str(s["count"]))),
    }


def main() -> None:
    towns = read_towns()
    kept = np.load(RAW / "fit.npz")
    steps = [step for step in STEPS if f"area{step}" in kept]
    fitted = {
        step: (kept[f"area{step}"], (kept[f"steady{step}"] < STEADY).astype(np.int64)) for step in steps
    }
    borders = shared_borders(json.loads((DATA / "towns.topo.json").read_text()))
    page = build(towns, read_flows(towns.codes), borders, fitted)
    (DATA / "towns.json").write_text(json.dumps(page, ensure_ascii=False, separators=(",", ":")) + "\n")


if __name__ == "__main__":
    main()
