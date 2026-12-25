"""Which countries reported no trade in a year.

BACI merges the reports of both partners, so one report is enough for a figure. Where neither
country reports, the trade is absent and looks like zero. The file doesn't say who reported, but
the silent countries give themselves away: they are all at zero with each other.

So start from every country, and keep removing the one that trades with the largest part of the
others, until nobody left trades with more than a few. The idea comes from the trade-distance map.
"""

import numpy as np
from numpy.typing import NDArray

# A zero says something only between countries large enough to trade: at least this much, in
# thousands of dollars, both ways together, if trade depended on size alone. A country counts as
# silent only if it is found with both limits, since each alone lets in a few that did report.
CLUES = (1e4, 3e4)
SHARE = 0.97


def silent(trade: NDArray[np.float64]) -> list[int]:
    """The rows of `trade` (seller by buyer, all products) that seem not to have reported."""
    groups = [_group(trade, clue) for clue in CLUES]
    return [int(index) for index in np.flatnonzero(np.logical_and.reduce(groups))]


def _group(trade: NDArray[np.float64], clue: float) -> NDArray[np.bool_]:
    expected = np.outer(trade.sum(axis=1), trade.sum(axis=0)) / max(trade.sum(), 1.0)
    telling = expected + expected.T >= clue
    np.fill_diagonal(telling, False)
    zero = trade + trade.T == 0
    group = np.ones(len(trade), dtype=bool)
    while group.any():
        partners = telling[:, group].sum(axis=1)
        zeros = (telling & zero)[:, group].sum(axis=1) / np.maximum(partners, 1)
        zeros[partners == 0] = 1.0
        zeros[~group] = np.inf
        least = int(zeros.argmin())
        if zeros[least] >= SHARE:
            break
        group[least] = False
    # A country without a single telling partner in the group gives no evidence either way.
    evidence = telling[:, group].sum(axis=1) > 0
    return np.asarray(group & evidence)
