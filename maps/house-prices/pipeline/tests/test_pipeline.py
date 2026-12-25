"""Properties that must hold whatever the data. All figures here are invented."""

import json
from dataclasses import replace

import pytest

from house_prices.cli import to_json
from house_prices.mef import Income, incomes
from house_prices.omi import NET_TO_GROSS, Zone, read_rows, zones
from house_prices.robustness import compare
from house_prices.towns import Rule, centre_only, every_zone, match, no_rural

CAPTION = "Quotazioni Immobiliari : Valori di Mercato - Semestre 2024/2\n"
COLUMNS = (
    "Comune_amm;Comune_descrizione;Fascia;LinkZona;Cod_Tip;Stato;Stato_prev;"
    "Compr_min;Compr_max;Sup_NL_compr;Loc_min;Loc_max;Sup_NL_loc;\n"
)


def read(*rows: str) -> list[Zone]:
    return zones(read_rows([CAPTION, COLUMNS, *(row + ";\n" for row in rows)]))


ZONES = [
    Zone("A001", "ALFA", "B", 3000, 10),
    Zone("A001", "ALFA", "D", 1000, 6),
    Zone("A001", "ALFA", "R", 500, None),
    Zone("B002", "BETA", "R", 700, None),
    Zone("C003", "GAMMA", "B", 900, 4),
    Zone("X999", "ONLY PRICED", "B", 900, 4),
]
INCOMES = [
    Income("A001", "001001", "ALFA", "AA", 100, 20000),
    Income("B002", "001002", "BETA", "AA", 100, 25000),
    Income("C003", "001003", "GAMMA", "AA", 100, 15000),
    Income("Y888", "001004", "ONLY EARNING", "AA", 100, 15000),
]


def test_prefers_ordinary_homes_in_the_usual_condition() -> None:
    rows = (
        "A001;ALFA;B;Z1;21;NORMALE;P;100;200;L;1;2;L",
        "A001;ALFA;B;Z1;20;OTTIMO;;900;1100;L;9;11;L",
        "A001;ALFA;B;Z1;20;NORMALE;P;400;600;L;4;5,5;L",
    )
    for order in (rows, rows[::-1]):
        assert read(*order) == [Zone("A001", "ALFA", "B", 500, 4.75)]


def test_net_rents_are_scaled_and_zero_rents_are_missing() -> None:
    net, none = read(
        "A001;ALFA;B;Z1;20;NORMALE;P;400;600;L;4;6;N",
        "A001;ALFA;B;Z2;20;NORMALE;P;400;600;L;0;0; ",
    )
    assert net.rent == pytest.approx(5 * NET_TO_GROSS)
    assert none.rent is None


def test_ignores_shops_and_unpriced_homes() -> None:
    assert (
        read(
            "A001;ALFA;B;Z1;5;NORMALE;P;400;600;L;4;6;L", "A001;ALFA;B;Z2;20;NORMALE;P;0;0;L;0;0;L"
        )
        == []
    )


def test_refuses_the_wrong_file_and_net_prices() -> None:
    with pytest.raises(ValueError):
        list(read_rows(["Informazioni di Zona OMI\n", COLUMNS]))
    with pytest.raises(ValueError):
        read("A001;ALFA;B;Z1;20;NORMALE;P;400;600;N;4;6;L")


def test_income_is_total_over_taxpayers_and_na_is_naples() -> None:
    head = "Anno di imposta;Codice catastale;Codice Istat Comune;Denominazione Comune;Sigla Provincia;Numero contribuenti;"
    total = "Reddito complessivo - Ammontare in euro\n"
    (town,) = incomes([head + total, "2024;F839;63049;NAPOLI;NA;4;100000\n", "2024;0;0;0;0;9;5\n"])
    assert (town.average, town.istat, town.province) == (25000, "063049", "NA")
    split = (
        "Reddito complessivo da 0 a 10 euro - Ammontare in euro;"
        "Reddito complessivo oltre 10 euro - Ammontare in euro \n"
    )
    (old,) = incomes([head + split, "2024;F839;063049;NAPOLI;NA;4;40000;60000\n"])
    assert old == town


def test_doubling_prices_doubles_years() -> None:
    doubled = [replace(zone, price=zone.price * 2) for zone in ZONES]
    before, after = match(ZONES, INCOMES).towns, match(doubled, INCOMES).towns
    assert [t.years for t in after] == pytest.approx([2 * t.years for t in before])


@pytest.mark.parametrize("rule", [no_rural, every_zone, centre_only])
def test_price_lies_between_cheapest_and_dearest(rule: Rule) -> None:
    towns = match(ZONES, INCOMES, rule).towns
    assert len(towns) == 3
    assert all(t.cheapest <= t.price <= t.dearest for t in towns)


def test_every_town_is_shown_or_listed() -> None:
    matched = match(ZONES, INCOMES)
    assert len(matched.towns) + len(matched.without_price) == len(INCOMES)
    assert matched.without_price == ["ONLY EARNING (Y888)"]
    assert matched.without_income == ["ONLY PRICED (X999)"]


def test_rural_zones_count_only_where_there_is_nothing_else() -> None:
    alfa, beta, _ = match(ZONES, INCOMES).towns
    assert (alfa.price, alfa.rent) == (2000, 8)
    assert (beta.price, beta.rent) == (700, None)


def test_output_and_order_of_input() -> None:
    data = json.loads(to_json(match(ZONES, INCOMES), "2024/2", 2024))
    assert all(len(row) == len(data["columns"]) for row in data["rows"])
    assert match(ZONES[::-1], INCOMES[::-1]) == match(ZONES, INCOMES)
    assert compare(ZONES, INCOMES)["no rural zones"] == pytest.approx(1)
