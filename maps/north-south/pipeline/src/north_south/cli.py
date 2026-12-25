"""north-south history PDF | north-south eurostat: write the files the page loads."""

import json
import sys
from pathlib import Path

from north_south.eurostat import compare, fetch
from north_south.history import read_history, table_text

DATA = Path(__file__).parents[3] / "data"


def main() -> None:
    match sys.argv[1:]:
        case ["history", pdf]:
            write("history.json", read_history(table_text(Path(pdf))))
        case ["eurostat"]:
            gdp = fetch("nama_10r_2gdp", "MIO_EUR")
            write("eurostat.json", compare(gdp, fetch("nama_10r_3popgdp", "THS")))
        case _:
            raise SystemExit(__doc__)


def write(name: str, content: dict[str, object]) -> None:
    target = DATA / name
    target.write_text(json.dumps(content, separators=(",", ":")) + "\n")
    print(f"Wrote {target}")
