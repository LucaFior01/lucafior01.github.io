"""The part of trade that goes by sea."""

from pathlib import Path

import numpy as np
import pytest

from straits.trade import fit_sea_shares, landmasses, read_baci


def test_landmasses_join_countries_through_others() -> None:
    mass = landmasses({"PRT": {"ESP"}, "ESP": {"PRT", "FRA"}, "FRA": {"ESP"}, "JPN": set()})
    assert mass["PRT"] == mass["FRA"] != mass["JPN"]


def test_the_fit_meets_every_known_share_and_keeps_neighbours_ashore() -> None:
    random = np.random.default_rng(1)
    size = 12
    value = random.lognormal(3, 1, (size, size)) * (1 - np.eye(size))
    land = np.zeros((size, size))
    land[0, 1] = land[1, 0] = -4
    # Shares that some real pattern could have made.
    true = 1 / (1 + np.exp(-(random.normal(1, 0.7, (size, 1)) + random.normal(0, 0.7, (1, size)) + land)))
    exports, imports = ((value * true).sum(axis) / value.sum(axis) for axis in (1, 0))
    share = fit_sea_shares(value, exports, imports, land)
    assert (value * share).sum(1) / value.sum(1) == pytest.approx(exports, abs=1e-3)
    assert (value * share).sum(0) / value.sum(0) == pytest.approx(imports, abs=1e-3)
    assert ((share > 0) & (share < 1)).all()
    assert share[0, 1] == min(share[0, 1:])


def test_a_country_without_a_known_share_gets_a_middling_one() -> None:
    value = np.ones((3, 3)) - np.eye(3)
    share = fit_sea_shares(value, np.array([0.6, 0.6, np.nan]), np.array([0.6, 0.6, np.nan]), np.zeros((3, 3)))
    assert 0.3 < share[2, 0] < 0.9


def test_baci_products_are_summed_and_taiwan_is_named(tmp_path: Path) -> None:
    (tmp_path / "trade.csv").write_text(
        "t,i,j,k,v,q\n2024,490,380,010101,1.5,1\n2024,490,380,010102,2.5,1\n2024,380,999,010102,9,1\n"
    )
    (tmp_path / "codes.csv").write_text(
        "country_code,country_name,country_iso2,country_iso3\n380,Italy,IT,ITA\n490,Other,N/A,S19\n"
    )
    assert read_baci(tmp_path / "trade.csv", tmp_path / "codes.csv") == {("TWN", "ITA"): 4.0}
