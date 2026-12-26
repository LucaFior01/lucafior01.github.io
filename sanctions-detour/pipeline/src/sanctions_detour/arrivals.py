"""Did goods sold to a country arrive there? What the EU says it sold, against what the country
says it bought from the EU, both from UN Comtrade.

The two never match exactly: arrivals include freight, and some goods are recorded under another
origin. So the page compares each country's ratio with its own ratio before the war.
"""

import json
import time
import urllib.parse
import urllib.request
from typing import Any

from sanctions_detour.goods import EUROSTAT_CODES

API = "https://comtradeapi.un.org/public/v1/preview/C/A/HS"
EU_NUMBERS = (
    *(40, 56, 100, 191, 196, 203, 208, 233, 246, 251, 276, 300, 348, 372),
    *(380, 428, 440, 442, 470, 528, 616, 620, 642, 703, 705, 724, 752),
)
COUNTRIES = {"KGZ": 417, "ARM": 51, "KAZ": 398, "GEO": 268, "UZB": 860, "TUR": 792}
YEARS = (2019, 2021, 2022, 2023, 2024)
LIMIT = 500  # The open service cuts longer answers without saying so.


def ask(reporter: str, partner: str, year: int, flow: str, codes: str) -> list[dict[str, Any]]:
    query = {
        "reporterCode": reporter,
        "partnerCode": partner,
        "period": year,
        "flowCode": flow,
        "cmdCode": codes,
        "partner2Code": 0,
        "motCode": 0,
        "customsCode": "C00",
        "maxRecords": LIMIT,
    }
    for attempt in range(6):
        try:
            with urllib.request.urlopen(f"{API}?{urllib.parse.urlencode(query)}", timeout=40) as r:
                rows: list[dict[str, Any]] = json.load(r)["data"]
                break
        except OSError:
            time.sleep(3 * (attempt + 1))
    else:
        raise RuntimeError(f"No answer for {reporter[:8]} {partner[:8]} {year}")
    time.sleep(1)
    if len(rows) >= LIMIT:
        raise RuntimeError("The answer was cut. Ask for fewer codes at a time")
    return rows


def total(reporter: str, partner: str, year: int, flow: str) -> float:
    codes = sorted(EUROSTAT_CODES)
    return sum(
        float(row["primaryValue"])
        for start in range(0, len(codes), 14)
        for row in ask(reporter, partner, year, flow, ",".join(codes[start : start + 14]))
    )


def fetch() -> dict[str, object]:
    eu = ",".join(map(str, EU_NUMBERS))
    arrived: dict[str, list[float | None]] = {}
    for place, number in COUNTRIES.items():
        shares: list[float | None] = []
        for year in YEARS:
            sent = total(eu, str(number), year, "X")
            received = total(str(number), eu, year, "M")
            # Nothing received at all: the country didn't report this year.
            shares.append(round(received / sent, 3) if received > 0 else None)
        arrived[place] = shares
        print(place, shares)
    return {"source": "UN Comtrade", "years": list(YEARS), "arrived": arrived}
