"""Ports, and how they are grouped into coasts."""

from pathlib import Path

import pytest

from straits.lanes import PASSAGES, Lanes, Router, load_lanes
from straits.ports import Port, coasts_of, locate, plain, sum_ports


@pytest.fixture(scope="module")
def lanes() -> Lanes:
    return load_lanes()


@pytest.fixture(scope="module")
def shut(lanes: Lanes) -> Router:
    return Router(lanes, tuple(p.id for p in PASSAGES))


def test_plain_names() -> None:
    assert plain("São  Sebastião (Brazil)") == plain("SAO SEBASTIAO") == "sao sebastiao"


def test_a_name_shared_by_two_countries_goes_to_the_nearer() -> None:
    places = {"san juan": [((-66.1, 18.5), "Puerto Rico"), ((-75.2, -15.4), "Peru")]}
    assert locate("San Juan", (-75.0, -9.0), places) == (-75.2, -15.4)
    assert locate("San Juan", (105.0, 60.0), places) is None  # on the other side of the world
    assert locate("Nowhere", (0.0, 0.0), places) is None


def test_ports_are_summed_over_one_year(tmp_path: Path) -> None:
    rows = [
        "date-entry,port-name,GID_0,Export_value",
        "2019-01-01,Genoa,ITA,2",
        "2019-05-01,Genoa,ITA,3",
        "2020-01-01,Genoa,ITA,9",
        "2019-02-01,Bari,ITA,",
    ]
    (tmp_path / "daily.csv").write_text("\n".join(rows))
    assert sum_ports(tmp_path / "daily.csv", "2019") == {("ITA", "Genoa"): 5.0}


def test_coasts_are_split_by_passages_and_add_up(lanes: Lanes, shut: Router) -> None:
    ports = [
        Port("SAU", "Jeddah", (39.1, 21.5), 10, 40),
        Port("SAU", "Yanbu", (38.0, 24.1), 20, 5),
        Port("SAU", "Dammam", (50.2, 26.5), 60, 30),
        Port("SAU", "Jubail", (49.7, 27.0), 10, 25),
    ]
    coasts = coasts_of(ports, lanes, shut)
    assert {coast.name for coast in coasts} == {"Dammam", "Jeddah"}
    assert sum(coast.out for coast in coasts) == pytest.approx(1)
    assert sum(coast.into for coast in coasts) == pytest.approx(1)
    assert next(coast for coast in coasts if coast.name == "Dammam").out == pytest.approx(0.7)


def test_a_country_without_figures_still_has_a_coast(lanes: Lanes, shut: Router) -> None:
    assert [(c.out, c.into) for c in coasts_of([Port("NRU", "", (166.9, -0.5), 0, 0)], lanes, shut)] == [(1, 1)]
