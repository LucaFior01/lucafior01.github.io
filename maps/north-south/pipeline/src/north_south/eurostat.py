"""GDP per person from Eurostat, Italy = 100, 2000 onwards."""

import json
import urllib.request
from typing import Any

from north_south.regions import AREAS, REGIONS

API = "https://ec.europa.eu/eurostat/api/dissemination/statistics/1.0/data"
Figures = dict[tuple[str, str], float]  # (place, year)

NUTS = sorted({nuts for _, codes in REGIONS.values() for nuts in codes})


def fetch(dataset: str, unit: str) -> Figures:
    places = "&".join(f"geo={place}" for place in ["IT", *NUTS])
    url = f"{API}/{dataset}?format=JSON&unit={unit}&{places}"
    with urllib.request.urlopen(url, timeout=90) as response:
        return read(json.load(response))


def read(answer: dict[str, Any]) -> Figures:
    """Eurostat numbers the cells along its dimensions. Only place and year vary here."""
    sizes = dict(zip(answer["id"], answer["size"], strict=True))
    if any(size != 1 for name, size in sizes.items() if name not in ("geo", "time")):
        raise ValueError(f"More than one unit in the answer: {sizes}")
    places = answer["dimension"]["geo"]["category"]["index"]
    years = answer["dimension"]["time"]["category"]["index"]
    if list(answer["id"])[-2:] != ["geo", "time"]:
        raise ValueError("Eurostat changed the order of the dimensions")
    return {
        (place, year): float(answer["value"][str(row * len(years) + column)])
        for place, row in places.items()
        for year, column in years.items()
        if str(row * len(years) + column) in answer["value"]
    }


def compare(gdp: Figures, people: Figures) -> dict[str, object]:
    """Each region and area against Italy. Areas are added up, not averaged."""
    years = sorted({year for place, year in gdp if place == "IT"})

    def against_italy(places: list[str]) -> list[float]:
        def per_person(chosen: list[str], year: str) -> float:
            return sum(gdp[p, year] for p in chosen) / sum(people[p, year] for p in chosen)

        return [round(100 * per_person(places, y) / per_person(["IT"], y), 1) for y in years]

    return {
        "years": [int(year) for year in years],
        "regions": {code: against_italy(list(nuts)) for code, (_, nuts) in REGIONS.items()},
        "areas": {
            area: against_italy([nuts for code in codes for nuts in REGIONS[code][1]])
            for area, (_, codes) in AREAS.items()
        },
    }
