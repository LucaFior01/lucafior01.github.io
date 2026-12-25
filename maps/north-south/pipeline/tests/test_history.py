"""The table reader, on an invented table laid out like the real one."""

import pytest

from north_south.history import YEARS, read_history, read_row
from north_south.regions import AREAS, REGIONS


def table(rows: dict[str, list[int]]) -> str:
    lines = [f"  {name} " + "  ".join(f"{n:03d}" for n in row) for name, row in rows.items()]
    return "\n".join(["Table 1", " ".join(map(str, YEARS)), *lines, "Notes: Veneto and others."])


NAMES = [name for name, _ in REGIONS.values()] + [name for name, _ in AREAS.values()]
INVENTED = {
    name: [40 + 3 * k + column for column in range(len(YEARS))] for k, name in enumerate(NAMES)
}


def test_every_row_goes_to_its_own_region() -> None:
    history = read_history(table(INVENTED))
    assert history["regions"] == {code: INVENTED[name] for code, (name, _) in REGIONS.items()}
    assert history["areas"] == {area: INVENTED[name] for area, (name, _) in AREAS.items()}


def test_a_short_row_is_refused() -> None:
    text = table(INVENTED | {"Veneto": INVENTED["Veneto"][:-1]})
    with pytest.raises(ValueError, match="Veneto"):
        read_row(text, "Veneto")


def test_the_same_row_twice_is_refused() -> None:
    with pytest.raises(ValueError, match="Molise"):
        read_row(table(INVENTED) + "\n" + table(INVENTED), "Molise")


def test_each_region_is_in_one_area() -> None:
    assert sorted(code for _, codes in AREAS.values() for code in codes) == sorted(REGIONS)
