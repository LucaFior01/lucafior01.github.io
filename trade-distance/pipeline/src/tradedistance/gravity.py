"""The gravity model: what trade would be if only size and distance mattered.

    expected trade from o to d = A[o] * B[d] * distance[o, d] ** beta

A and B are set so that every country's expected exports and imports add up to
its actual ones. So the model never says that a country trades a lot or a little
overall, only with whom. beta (about -0.8) says how fast trade falls with
distance. It is the value a Poisson regression with one effect per exporter and
one per importer would give, the usual choice since Santos Silva and Tenreyro
(2006). That regression is solved by exactly two conditions:

1. the totals of every exporter and importer match, and
2. sum((actual - expected) * log(distance)) = 0.

`scale_to_totals` meets the first for a given beta, by scaling rows and columns
in turn. `fit` then looks for the beta that meets the second.
"""

from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

Matrix = NDArray[np.float64]

TOLERANCE = 1e-10
MAX_ROUNDS = 20_000


@dataclass(frozen=True)
class Gravity:
    beta: float
    exporter: Matrix  # log A; -inf for a country that exports nothing
    importer: Matrix  # log B
    expected: Matrix  # same shape and unit as the trade it was fitted to


def scale_to_totals(
    pull: Matrix, exports: Matrix, imports: Matrix, start: Matrix | None = None
) -> tuple[Matrix, Matrix]:
    """Find a and b so that a[o] * pull[o, d] * b[d] has the given row and column totals."""
    b = np.ones_like(imports) if start is None else start
    a = np.zeros_like(exports)
    for _ in range(MAX_ROUNDS):
        a = np.divide(exports, pull @ b, out=np.zeros_like(exports), where=exports > 0)
        reached = a @ pull
        b = np.divide(imports, reached, out=np.zeros_like(imports), where=imports > 0)
        # The columns match by construction, so only the rows can still be off.
        off = np.abs(a * (pull @ b) - exports).max() / exports.max()
        if off < TOLERANCE:
            return a, b
    raise RuntimeError("the totals did not settle")


def fit(trade: Matrix, distance: Matrix, unknown: NDArray[np.bool_] | None = None) -> Gravity:
    """Fit the model to a table of trade, exporters in rows and importers in columns.

    The diagonal (trade inside a country) is ignored: the data has none. So are the pairs
    marked as unknown, whose expected trade comes out as zero.
    """
    count = len(trade)
    if trade.shape != (count, count) or distance.shape != trade.shape:
        raise ValueError("trade and distance must be square and of the same size")
    if (trade < 0).any() or not np.isfinite(trade).all():
        raise ValueError("trade must be finite and not negative")
    between = ~np.eye(count, dtype=bool)
    if not (distance[between] > 0).all():
        raise ValueError("every pair of countries needs a distance above zero")

    if unknown is not None:
        between &= ~unknown
    actual = np.where(between, trade, 0.0)
    log_distance = np.log(np.where(between, distance, 1.0))
    # Centred, so that the powers stay near 1 whatever the unit of distance.
    centre = float(log_distance[between].mean())
    log_distance = np.where(between, log_distance - centre, 0.0)
    exports, imports = actual.sum(axis=1), actual.sum(axis=0)
    warm: Matrix | None = None

    def solve(beta: float) -> tuple[float, Matrix, Matrix, Matrix]:
        nonlocal warm
        pull = np.where(between, np.exp(beta * log_distance), 0.0)
        a, b = scale_to_totals(pull, exports, imports, warm)
        warm = np.where(b > 0, b, 1.0)
        expected = a[:, None] * pull * b[None, :]
        return float(((actual - expected) * log_distance).sum()), a, b, expected

    # The gap falls steadily as beta rises, so halving the interval always finds it.
    low, high = -5.0, 3.0
    while high - low > 1e-9:
        middle = (low + high) / 2
        if solve(middle)[0] > 0:
            low = middle
        else:
            high = middle
    beta = (low + high) / 2
    _, a, b, expected = solve(beta)
    with np.errstate(divide="ignore"):
        exporter, importer = np.log(a) - beta * centre, np.log(b)
    return Gravity(beta, exporter, importer, expected)
