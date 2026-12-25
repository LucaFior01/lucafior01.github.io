"""Read the OMI price file and pick one ordinary home per zone.

OMI (the property market observatory of the Agenzia delle Entrate) gives, for each
zone of a town and each type of building, a lowest and a highest price per square metre.
"""

import csv
import re
from collections import defaultdict
from collections.abc import Iterable, Iterator
from dataclasses import dataclass

ORDINARY = "20"  # "Abitazioni civili"
ECONOMIC = "21"  # "Abitazioni di tipo economico", used where a zone has no ordinary homes
RURAL = "R"
CENTRE = "B"

# Some provinces quote rent per net square metre (inside the walls), others per gross one.
# Prices are always gross, so net rents are scaled down to match. The factor is an
# assumption: about 15% of a home's gross area is walls.
NET_TO_GROSS = 0.85


@dataclass(frozen=True)
class Zone:
    """The price of an ordinary home in one zone."""

    town: str  # cadastral code, such as H501 for Rome
    name: str
    band: str  # B centre, C semi-centre, D outskirts, E suburbs, R rural
    price: float  # euros per gross square metre, middle of the range
    rent: float | None  # euros per gross square metre per month


def number(text: str) -> float:
    """Read an Italian number: '5,1' is 5.1 and an empty cell is 0."""
    return float(text.strip().replace(",", ".") or 0)


def half_year(caption: str) -> str:
    """The half-year the prices are for, as OMI writes it: "2024/2"."""
    found = re.search(r"Valori di Mercato - Semestre (\d{4}/[12])", caption)
    if found is None:
        raise ValueError(f"Not an OMI price file. It starts with: {caption[:80]!r}")
    return found[1]


def read_rows(lines: Iterable[str]) -> Iterator[dict[str, str]]:
    """Read the VALORI file, whose first line is a caption and not the column names."""
    rest = iter(lines)
    half_year(next(rest, ""))
    yield from csv.DictReader(rest, delimiter=";")


def _preference(row: dict[str, str]) -> tuple[bool, bool, bool]:
    """Sort key: ordinary homes first, then the zone's usual condition, then 'normale'."""
    return (row["Cod_Tip"] != ORDINARY, row["Stato_prev"] != "P", row["Stato"] != "NORMALE")


def _zone(row: dict[str, str]) -> Zone:
    rent = (number(row["Loc_min"]) + number(row["Loc_max"])) / 2
    if row["Sup_NL_loc"].strip() == "N":
        rent *= NET_TO_GROSS
    return Zone(
        town=row["Comune_amm"].strip(),
        name=row["Comune_descrizione"].strip(),
        band=row["Fascia"].strip(),
        price=(number(row["Compr_min"]) + number(row["Compr_max"])) / 2,
        rent=rent or None,
    )


def zones(rows: Iterable[dict[str, str]]) -> list[Zone]:
    """One price per zone. Zones with no priced home are left out."""
    homes: dict[str, list[dict[str, str]]] = defaultdict(list)
    for row in rows:
        if row["Cod_Tip"] not in (ORDINARY, ECONOMIC) or number(row["Compr_max"]) <= 0:
            continue
        if row["Sup_NL_compr"].strip() == "N":
            raise ValueError(f"Zone {row['LinkZona']} prices homes per net square metre")
        homes[row["LinkZona"]].append(row)
    return [_zone(min(found, key=_preference)) for found in homes.values()]
