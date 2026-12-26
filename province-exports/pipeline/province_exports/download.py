"""Downloads ISTAT's export figures into raw/, one file per year and kind.

uv run python -m province_exports.download
"""

import json
import time
import urllib.error
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

HERE = Path(__file__).resolve().parents[2]
RAW = HERE / "raw"
DATA = HERE / "data"
YEARS = range(1995, 2026)
KINDS = ("products", "buyers")

SERVICE = "https://esploradati.istat.it/Coeweb/databrowserhub/api/core/nodes/1/datasets/IT1,{},1.0/data"
OLDER = "DF_CPA_AT2007_COE_OPT_A_REG_ALL"  # 1991 to 2023
RECENT = "DF_DCSE_CPA_ATECO2007_COE_A_Q_CONJ"  # from 2020
SITE = "https://www.istat.it/"
FILES = {
    "Limiti01012022_g.zip": "storage/cartografia/confini_amministrativi/generalizzati/2022/",
    "SLL2011_shapefile.zip": "storage/sll2011/",
    "Elenco-distretti-industriali-2001-2011.zip": "wp-content/uploads/2015/02/",
    "Raccordo-comuni-2011-distretti-2011.zip": "wp-content/uploads/2024/03/",
}


def question(kind: str, year: int) -> bytes:
    """Yearly exports of every province: by product to the whole world, or by country for all products."""
    fixed = {"FREQ": "A", "DATA_TYPE": "EV", "ADJUSTMENT": "N"}
    fixed |= {"PARTNER_COUNTRY": "WORLD"} if kind == "products" else {"CPA_ATECO2007_COE": "ALL"}
    filters: list[dict[str, object]] = [
        {"id": key, "filterValues": [value], "type": "CodeValues", "period": 0}
        for key, value in fixed.items()
    ]
    period = {"from": f"{year}-01-01T00:00:00", "to": f"{year}-12-31T00:00:00"}
    filters.append({"id": "TIME_PERIOD", "filterValues": [], "type": "TimeRange", "period": 0, **period})
    return json.dumps(filters).encode()


def fetch(address: str, body: bytes | None = None, tries: int = 6) -> bytes:
    """The server often drops a connection, so ask again after a pause."""
    headers = {"Content-Type": "application/json", "Accept-Language": "en", "User-Agent": "Mozilla/5.0"}
    for attempt in range(1, tries + 1):
        try:
            with urllib.request.urlopen(
                urllib.request.Request(address, body, headers), timeout=180
            ) as answer:
                content: bytes = answer.read()
            if content:
                return content
        except (OSError, urllib.error.URLError) as error:
            print(f"  try {attempt}: {error}", flush=True)
        time.sleep(4 * attempt)
    raise SystemExit(f"No answer from {address}")


def save(path: Path, address: str, body: bytes | None = None) -> None:
    if path.exists():
        return
    content = fetch(address, body)
    path.write_bytes(content)
    print(path.name, len(content), flush=True)


def main() -> None:
    RAW.mkdir(exist_ok=True)
    for name, folder in FILES.items():
        save(RAW / name, SITE + folder + name)
    jobs = [(kind, year) for year in YEARS for kind in KINDS]
    # Two at a time: with more, the server drops connections.
    with ThreadPoolExecutor(2) as pool:
        waiting = [
            pool.submit(
                save,
                RAW / f"{kind}-{year}.json",
                SERVICE.format(OLDER if year < 2020 else RECENT),
                question(kind, year),
            )
            for kind, year in jobs
        ]
        for job in waiting:
            job.result()


if __name__ == "__main__":
    main()
