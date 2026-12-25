"""Read declared incomes by municipality, from the Ministry of Economy and Finance."""

import csv
from collections.abc import Iterable
from dataclasses import dataclass

TAXPAYERS = "Numero contribuenti"
TOTAL = "Reddito complessivo - Ammontare in euro"


@dataclass(frozen=True)
class Income:
    """Declared income in one municipality."""

    town: str  # cadastral code, the key shared with OMI
    istat: str  # six-digit ISTAT code, the key shared with the outlines
    name: str
    province: str
    taxpayers: int
    average: float  # euros a year, per taxpayer
    year: int = 0  # tax year


def _total(row: dict[str, str]) -> float:
    """Total income. Files of older years only have it split by income band."""
    if TOTAL in row:
        return float(row[TOTAL] or 0)
    bands = [k for k in row if k and k.startswith("Reddito complessivo") and "Ammontare" in k]
    if not bands:
        raise ValueError("No total income column in this file")
    return sum(float(row[band] or 0) for band in bands)


def incomes(lines: Iterable[str]) -> list[Income]:
    """Average income per taxpayer. Skips the row for taxpayers with no known town."""
    found = []
    for row in csv.DictReader(lines, delimiter=";"):
        taxpayers = int(row[TAXPAYERS] or 0)
        if row["Codice catastale"].strip() in ("", "0") or taxpayers == 0:
            continue
        found.append(
            Income(
                town=row["Codice catastale"].strip(),
                istat=row["Codice Istat Comune"].strip().zfill(6),
                name=row["Denominazione Comune"].strip(),
                province=row["Sigla Provincia"].strip(),
                taxpayers=taxpayers,
                average=_total(row) / taxpayers,
                year=int(row["Anno di imposta"]),
            )
        )
    return found
