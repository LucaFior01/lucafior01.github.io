"""CERDI-seadistance: the port it uses for each country, and the distances between them."""

from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path

from openpyxl import load_workbook

from straits.lanes import Point


def read_ports(path: Path) -> dict[str, list[Point]]:
    """Each country's ports, from the table that belongs to CERDI's shapefile (dBase: rows of fixed width)."""
    raw = path.read_bytes()
    count, first, width = (
        int.from_bytes(raw[4:8], "little"),
        int.from_bytes(raw[8:10], "little"),
        int.from_bytes(raw[10:12], "little"),
    )
    columns: dict[str, slice] = {}
    start = 1  # after the mark of a deleted row
    for at in range(32, first - 1, 32):
        name, size = raw[at : at + 11].split(b"\0")[0].decode("ascii"), raw[at + 16]
        columns[name] = slice(start, start + size)
        start += size
    ports: dict[str, list[Point]] = {}
    for k in range(count):
        row = raw[first + k * width : first + (k + 1) * width]
        code = row[columns["ISO"]].decode("latin-1").strip()
        if code:
            ports.setdefault(code, []).append((float(row[columns["X"]]), float(row[columns["Y"]])))
    return ports


def read_distances(path: Path) -> Iterator[tuple[str, str, float]]:
    """Km by sea between countries that both have a port of their own and no road between the capitals."""
    rows = load_workbook(path, read_only=True).worksheets[0].iter_rows(values_only=True)
    header = [str(name) for name in next(rows)]
    for values in rows:
        row = dict(zip(header, values, strict=False))
        if row["seadistance"] and not row["roaddistance"] and str(row["short"] or "0") == "0":
            yield str(row["iso1"]), str(row["iso2"]), float(str(row["seadistance"]))
