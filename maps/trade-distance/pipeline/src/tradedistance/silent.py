"""Tell "no trade" from "nobody told us".

The source merges the reports of both partners, so one report is enough for a figure. When
neither country reports, the figure is simply absent, and looks like zero. Russia and Belarus
traded $36 billion in 2021, stopped reporting, and seem to have traded nothing since.

The file doesn't say who reported. But countries that did not report give themselves away:
all of them are at zero with each other. So we look for a group whose members have (almost)
no trade among themselves. Start from every country and keep removing the one that trades
with most of the others, until nobody in the group trades with more than a few.
"""

import numpy as np
from numpy.typing import NDArray

from tradedistance.gravity import Matrix

# Zeros between two small, distant countries are often real, so they are no clue.
CLUE = 2e3  # thousands of dollars of expected trade, both ways together
SHARE = 0.97


def unreported(
    trade: Matrix, expected: Matrix, clue: float = CLUE, share: float = SHARE
) -> NDArray[np.bool_]:
    """The pairs at zero because neither country reported."""
    zero = trade + trade.T == 0
    np.fill_diagonal(zero, False)
    telling = expected + expected.T >= clue
    np.fill_diagonal(telling, False)
    group = np.ones(len(trade), dtype=bool)
    while group.any():
        partners = telling[:, group].sum(axis=1)
        silent = (telling & zero)[:, group].sum(axis=1)
        zeros = np.where(partners > 0, silent / np.maximum(partners, 1), 1.0)
        zeros[~group] = np.inf
        least = int(zeros.argmin())
        if zeros[least] >= share:
            break
        group[least] = False
    return np.asarray(zero & np.outer(group, group))
