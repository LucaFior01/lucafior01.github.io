"""Trade between countries, reduced to the part that goes by sea."""

from __future__ import annotations

from collections.abc import Mapping
from pathlib import Path

import numpy as np
import polars as pl
from numpy.typing import NDArray

from straits.countries import BACI_CODES

Floats = NDArray[np.float64]


def read_baci(trade: Path, codes: Path) -> dict[tuple[str, str], float]:
    """Value of all goods in thousand dollars, by exporter and importer."""
    iso = dict(pl.read_csv(codes).select("country_code", "country_iso3").iter_rows()) | BACI_CODES
    total = pl.scan_csv(trade).group_by("i", "j").agg(pl.col("v").sum()).collect()
    pairs: dict[tuple[str, str], float] = {}
    for i, j, value in total.iter_rows():
        exporter, importer = iso.get(i), iso.get(j)
        if exporter is not None and importer is not None and exporter != importer:
            pairs[exporter, importer] = pairs.get((exporter, importer), 0.0) + value
    return pairs


def read_sea_shares(path: Path) -> dict[str, float]:
    """The part of a country's exports (or imports) by value that goes by sea."""
    table = pl.read_csv(path).unique("iso3").filter(pl.col("v") > 0)
    return {code: min(1.0, sea / value) for code, value, sea in table.select("iso3", "v", "v_sea_predict").iter_rows()}


def landmasses(neighbours: Mapping[str, set[str]]) -> dict[str, int]:
    """A number for each group of countries joined by land borders."""
    mass: dict[str, int] = {}
    for start in sorted(neighbours):
        if start in mass:
            continue
        number, todo = len(set(mass.values())), [start]
        while todo:
            code = todo.pop()
            if code not in mass:
                mass[code] = number
                todo.extend(neighbours[code])
    return mass


def fit_sea_shares(value: Floats, exports: Floats, imports: Floats, land: Floats) -> Floats:
    """
    The part of each pair's trade that goes by sea.

    Known are each country's own shares, for exports and for imports. A pair's
    log-odds are the sum of a term for the exporter, one for the importer and
    `land`, which is negative where goods could go by land. The terms are
    moved until every country's total comes out right. NaN marks a country
    without a known share: its term stays at the average.
    """
    size = len(value)
    out, into = np.zeros(size), np.zeros(size)
    know_out, know_in = np.isfinite(exports), np.isfinite(imports)
    target_out = np.clip(np.where(know_out, exports, 0.5), 0.005, 0.995)
    target_in = np.clip(np.where(know_in, imports, 0.5), 0.005, 0.995)

    def share() -> Floats:
        return np.asarray(1 / (1 + np.exp(-(out[:, None] + into[None, :] + land))))

    def logit(p: Floats) -> Floats:
        q = np.clip(p, 1e-6, 1 - 1e-6)
        return np.asarray(np.log(q / (1 - q)))

    for _ in range(400):
        for terms, known, target, axis in ((out, know_out, target_out, 1), (into, know_in, target_in, 0)):
            total = value.sum(axis=axis)
            now = (value * share()).sum(axis=axis) / np.where(total > 0, total, 1)
            step = np.where(total > 0, logit(target) - logit(now), 0.0)
            terms += np.where(known, 0.7 * step, 0.0)
            terms[~known] = np.median(terms[known]) if known.any() else 0.0
            np.clip(terms, -12, 12, out=terms)
    return share()
