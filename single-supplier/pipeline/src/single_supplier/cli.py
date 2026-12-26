"""single-supplier RAW_FOLDER: write data/flows.json."""

import json
import sys
from pathlib import Path

from single_supplier.flows import EDITIONS, VERSION, build

MAP = Path(__file__).parents[3]
BOUNDARIES = MAP.parent / "website" / "boundaries" / "world.topo.json"


def main() -> None:
    if len(sys.argv) != 2:
        raise SystemExit("Which folder? single-supplier ../raw")
    target = MAP / "data" / "flows.json"
    raw = Path(sys.argv[1])
    downloads = {name: raw / f"BACI_{name}_V{VERSION}.zip" for name in set(EDITIONS.values())}
    target.write_text(json.dumps(build(downloads, BOUNDARIES), separators=(",", ":")))
    print(f"Wrote {target} ({target.stat().st_size / 1e6:.1f} MB)")
