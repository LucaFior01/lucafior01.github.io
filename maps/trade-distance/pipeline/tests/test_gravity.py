"""What must hold for the model, whatever the data."""

import numpy as np
import pytest
import statsmodels.api as sm

from tradedistance.gravity import Matrix, fit
from tradedistance.silent import unreported


def world(count: int = 14, seed: int = 3) -> tuple[Matrix, Matrix]:
    """Invented countries at random places, with noisy trade and one pair in ten at zero."""
    rng = np.random.default_rng(seed)
    places = rng.uniform(0, 10_000, (count, 2))
    distance = np.hypot(*(places[:, None] - places[None]).transpose(2, 0, 1)) + 100
    size = rng.lognormal(3, 1.5, count)
    trade = size[:, None] * rng.permutation(size)[None] * distance**-0.9
    trade *= rng.lognormal(0, 0.8, trade.shape) * (rng.uniform(size=trade.shape) > 0.1)
    np.fill_diagonal(trade, 0)
    return trade, distance


def test_expected_totals_are_the_actual_ones() -> None:
    trade, distance = world()
    expected = fit(trade, distance).expected
    np.testing.assert_allclose(expected.sum(axis=0), trade.sum(axis=0), rtol=1e-6)
    np.testing.assert_allclose(expected.sum(axis=1), trade.sum(axis=1), rtol=1e-6)


def test_trade_that_follows_the_model_is_exactly_as_expected() -> None:
    _, distance = world()
    rng = np.random.default_rng(1)
    trade = rng.lognormal(0, 1, (14, 1)) * rng.lognormal(0, 1, (1, 14)) * distance**-1.3
    np.fill_diagonal(trade, 0)
    result = fit(trade, distance)
    assert result.beta == pytest.approx(-1.3, abs=1e-6)
    np.testing.assert_allclose(result.expected, trade, rtol=1e-6)


def test_agrees_with_a_poisson_regression() -> None:
    trade, distance = world()
    count = len(trade)
    o, d = np.nonzero(~np.eye(count, dtype=bool))
    # One column per exporter, one per importer but the first, and distance.
    columns = np.column_stack([np.eye(count)[o], np.eye(count)[d][:, 1:], np.log(distance[o, d])])
    other = sm.GLM(trade[o, d], columns, family=sm.families.Poisson()).fit(tol=1e-12, maxiter=200)
    result = fit(trade, distance)
    assert result.beta == pytest.approx(other.params[-1], abs=1e-6)
    np.testing.assert_allclose(result.expected[o, d], other.fittedvalues, rtol=1e-5)


def test_units_do_not_matter() -> None:
    trade, distance = world()
    usual, other = fit(trade, distance), fit(trade * 0.92, distance / 1.609)
    assert other.beta == pytest.approx(usual.beta, abs=1e-7)
    np.testing.assert_allclose(other.expected / 0.92, usual.expected, rtol=1e-6)


def test_the_order_of_countries_does_not_matter() -> None:
    trade, distance = world()
    order = np.random.default_rng(0).permutation(len(trade))
    shuffled = np.ix_(order, order)
    result = fit(trade[shuffled], distance[shuffled])
    np.testing.assert_allclose(result.expected, fit(trade, distance).expected[shuffled], rtol=1e-6)


def test_effects_and_distance_give_the_expected_trade() -> None:
    """The page rebuilds expected trade this way."""
    trade, distance = world()
    trade[4] = 0  # a country that exports nothing
    result = fit(trade, distance)
    o, d = np.nonzero(~np.eye(len(trade), dtype=bool))
    rebuilt = np.exp(result.exporter[o] + result.importer[d] + result.beta * np.log(distance[o, d]))
    np.testing.assert_allclose(rebuilt, result.expected[o, d], rtol=1e-6)
    assert result.expected[4].sum() == 0


def test_a_missing_distance_is_refused() -> None:
    trade, distance = world()
    distance[0, 1] = 0
    with pytest.raises(ValueError, match="distance"):
        fit(trade, distance)


def test_zeros_between_countries_that_do_not_report_are_found_and_left_out() -> None:
    trade, distance = world(40)
    trade += 1e-3 * trade.max() * (trade == 0) * ~np.eye(40, dtype=bool)  # no other zeros
    quiet = np.array([2, 7, 11, 19, 23])
    hidden = trade.copy()
    hidden[np.ix_(quiet, quiet)] = 0
    # Two countries that do report, and really don't trade with each other.
    hidden[30, 31] = hidden[31, 30] = 0
    found = unreported(hidden, fit(hidden, distance).expected, clue=0)
    assert set(zip(*np.nonzero(found), strict=True)) == {
        (o, d) for o in quiet for d in quiet if o != d
    }
    result = fit(hidden, distance, found)
    assert (result.expected[found] == 0).all()
    np.testing.assert_allclose(result.expected.sum(axis=1), hidden.sum(axis=1), rtol=1e-6)
