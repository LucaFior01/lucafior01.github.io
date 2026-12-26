"""sanctions-detour trade RAW_ZIP | monthly | arrivals: write one of the files in data/."""

import json
import sys
from pathlib import Path

from sanctions_detour import arrivals, monthly, trade

MAP = Path(__file__).parents[3]
BOUNDARIES = MAP.parent / "website" / "boundaries" / "world.topo.json"


def main() -> None:
    match sys.argv[1:]:
        case ["trade", download]:
            data = trade.build(Path(download), BOUNDARIES)
        case ["monthly"]:
            data = monthly.fetch()
        case ["arrivals"]:
            data = arrivals.fetch()
        case _:
            raise SystemExit(__doc__)
    target = MAP / "data" / f"{sys.argv[1]}.json"
    target.write_text(json.dumps(data, separators=(",", ":")) + "\n")
    print(f"Wrote {target} ({target.stat().st_size / 1e6:.2f} MB)")
