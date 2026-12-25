"""Table 1 of Felice (2017): GDP per person of the regions, 1871-2011, Italy = 100."""

import re
from pathlib import Path

from pypdf import PdfReader

from north_south.regions import AREAS, REGIONS

YEARS = [1871, 1881, 1891, 1901, 1911, 1921, 1931, 1938, 1951, 1961, 1971, 1981, 1991, 2001, 2011]
TITLE = "Table 1. Per capita GDP of the Italian regions"
NEXT_TABLE = "Table 2. Per worker GDP"


def table_text(pdf: Path) -> str:
    """The text of Table 1, which runs over two pages."""
    text = "\n".join(page.extract_text() for page in PdfReader(pdf).pages)
    start = text.index(TITLE)
    return text[start : text.index(NEXT_TABLE, start)]


def read_row(text: str, name: str) -> list[int]:
    """One row of the table. A few figures are printed with a leading zero, as in 073."""
    figures = rf"((?:\s+\d{{2,3}}){{{len(YEARS)}}})(?!\S)"
    # Spaces may be lost or doubled in the PDF, so any amount will do.
    label = r"\s*".join(re.escape(word) for word in name.split())
    rows = re.findall(rf"^\s*{label}{figures}\s*$", text, flags=re.MULTILINE)
    if len(rows) != 1:
        raise ValueError(f"{name}: expected one row of {len(YEARS)} figures, found {len(rows)}")
    return [int(figure) for figure in rows[0].split()]


def read_history(text: str) -> dict[str, object]:
    return {
        "years": YEARS,
        "regions": {code: read_row(text, name) for code, (name, _) in REGIONS.items()},
        "areas": {area: read_row(text, name) for area, (name, _) in AREAS.items()},
    }
