"""The comparison with Italy, on invented figures."""

import json
from pathlib import Path

import pytest

from north_south.eurostat import NUTS, Figures, compare, read
from north_south.regions import AREAS, REGIONS

PEOPLE: Figures = {(place, "2024"): 100.0 + 10 * k for k, place in enumerate(NUTS)}


def with_italy(figures: Figures) -> Figures:
    return figures | {("IT", "2024"): sum(figures.values())}


def test_equal_income_is_100_everywhere() -> None:
    gdp = {key: 30 * count for key, count in PEOPLE.items()}
    result = compare(with_italy(gdp), with_italy(PEOPLE))
    assert result["regions"] == {code: [100.0] for code in REGIONS}
    assert result["areas"] == {area: [100.0] for area in AREAS}


def test_doubling_every_income_changes_nothing() -> None:
    gdp = {key: (20 + k) * count for k, (key, count) in enumerate(PEOPLE.items())}
    double = {key: 2 * value for key, value in gdp.items()}
    people = with_italy(PEOPLE)
    assert compare(with_italy(gdp), people) == compare(with_italy(double), people)


def test_cells_are_read_by_place_and_year() -> None:
    answer = {
        "id": ["freq", "unit", "geo", "time"],
        "size": [1, 1, 2, 2],
        "dimension": {
            "geo": {"category": {"index": {"IT": 0, "ITC1": 1}}},
            "time": {"category": {"index": {"2023": 0, "2024": 1}}},
        },
        "value": {"0": 1, "1": 2, "3": 4},
    }
    assert read(answer) == {("IT", "2023"): 1, ("IT", "2024"): 2, ("ITC1", "2024"): 4}
    with pytest.raises(ValueError, match="unit"):
        read(answer | {"size": [1, 2, 2, 2]})


def test_the_published_file_has_every_region_and_year() -> None:
    data = json.loads((Path(__file__).parents[2] / "data" / "eurostat.json").read_text())
    years = data["years"]
    assert years == list(range(years[0], years[-1] + 1))
    assert set(data["regions"]) == set(REGIONS)
    assert all(len(row) == len(years) for row in data["regions"].values())
    for area, (_, codes) in AREAS.items():
        for column, value in enumerate(data["areas"][area]):
            inside = [data["regions"][code][column] for code in codes]
            assert min(inside) <= value <= max(inside)
