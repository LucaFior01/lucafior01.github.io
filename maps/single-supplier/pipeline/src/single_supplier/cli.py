"""single-supplier RAW_ZIP: write data/flows.json."""

import json
import sys
from pathlib import Path

from single_supplier.flows import build

MAP = Path(__file__).parents[3]
BOUNDARIES = MAP.parents[1] / "boundaries" / "world.topo.json"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Which file? single-supplier ../raw/BACI_HS17_V202601.zip")
    target = MAP / "data" / "flows.json"
    target.write_text(json.dumps(build(Path(sys.argv[1]), BOUNDARIES), separators=(",", ":")))
    print(f"Wrote {target} ({target.stat().st_size / 1e6:.1f} MB)")
