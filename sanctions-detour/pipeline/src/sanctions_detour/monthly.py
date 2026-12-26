"""EU exports of the goods by month, for the countries on the route, from Eurostat."""

import json
import urllib.parse
import urllib.request
from collections import defaultdict
from concurrent.futures import ThreadPoolExecutor
from typing import Any

from sanctions_detour.goods import EUROSTAT_CODES, LIST

API = "https://ec.europa.eu/eurostat/api/comext/dissemination/statistics/1.0/data/DS-045409"
FIRST = "2019-01"
# Our code -> Eurostat's.
PARTNERS = {
    "KGZ": "KG",
    "ARM": "AM",
    "KAZ": "KZ",
    "UZB": "UZ",
    "GEO": "GE",
    "AZE": "AZ",
    "TJK": "TJ",
    "TUR": "TR",
    "ARE": "AE",
    "HKG": "HK",
    "CHN": "CN",
    "IND": "IN",
    "RUS": "RU",
    "BLR": "BY",
}
BATCH = 18  # A longer list of codes is refused.


def ask(partner: str, codes: list[str]) -> Any:
    fixed = {
        "format": "JSON",
        "freq": "M",
        "reporter": "EU27_2020",
        "partner": partner,
        "flow": "2",  # exports
        "indicators": "VALUE_IN_EUROS",
        "sinceTimePeriod": FIRST,
    }
    query = urllib.parse.urlencode([*fixed.items(), *(("product", code) for code in codes)])
    with urllib.request.urlopen(f"{API}?{query}", timeout=90) as answer:
        return json.load(answer)


def read(answer: Any) -> dict[tuple[str, str], float]:
    """(code, month) -> euros. The answer numbers its cells row by row: codes, then months."""
    dimension = answer["dimension"]
    codes = {place: code for code, place in dimension["product"]["category"]["index"].items()}
    months = {place: month for month, place in dimension["time"]["category"]["index"].items()}
    return {
        (codes[int(cell) // len(months)], months[int(cell) % len(months)]): value
        for cell, value in answer["value"].items()
    }


def add_up(cells: dict[tuple[str, str], float]) -> dict[str, list[float]]:
    """month -> euros for each group."""
    groups = list(LIST)
    totals: dict[str, list[float]] = defaultdict(lambda: [0.0] * len(groups))
    for (code, month), euros in cells.items():
        totals[month][groups.index(EUROSTAT_CODES[code])] += euros
    return dict(totals)


def fetch() -> dict[str, object]:
    codes = sorted(EUROSTAT_CODES)
    batches = [codes[start : start + BATCH] for start in range(0, len(codes), BATCH)]
    jobs = [(place, batch) for place in PARTNERS for batch in batches]
    with ThreadPoolExecutor(4) as pool:
        answers = list(pool.map(lambda job: read(ask(PARTNERS[job[0]], job[1])), jobs))
    cells: dict[str, dict[tuple[str, str], float]] = {place: {} for place in PARTNERS}
    for (place, _), answer in zip(jobs, answers, strict=True):
        cells[place].update(answer)
    totals = {place: add_up(found) for place, found in cells.items()}
    # The latest months are empty until they are published.
    last = max(month for found in totals.values() for month in found)
    months = months_between(FIRST, last)
    empty = [0.0] * len(LIST)
    return {
        "source": "Eurostat, DS-045409",
        "months": months,
        # Thousands of euros: for each country and group, one value per month.
        "exports": {
            place: [
                [round(found.get(month, empty)[group] / 1000) for month in months]
                for group in range(len(LIST))
            ]
            for place, found in totals.items()
        },
    }


def months_between(first: str, last: str) -> list[str]:
    year, month = map(int, first.split("-"))
    found = [first]
    while found[-1] < last:
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
        found.append(f"{year}-{month:02}")
    return found
