import json
from pathlib import Path

from sanctions_detour.monthly import PARTNERS, add_up, months_between, read

DATA = Path(__file__).parents[2] / "data"

ANSWER = {
    "dimension": {
        "product": {"category": {"index": {"854231": 0, "845710": 1}}},
        "time": {"category": {"index": {"2021-01": 0, "2021-02": 1, "2021-03": 2}}},
    },
    "value": {"0": 5, "2": 7, "4": 11},
}


def test_cells_are_read_row_by_row() -> None:
    cells = read(ANSWER)
    assert cells == {
        ("854231", "2021-01"): 5,
        ("854231", "2021-03"): 7,
        ("845710", "2021-02"): 11,
    }
    assert add_up(cells)["2021-02"] == [0, 0, 0, 0, 0, 11]


def test_months_run_on_over_the_year() -> None:
    assert months_between("2021-11", "2022-02") == ["2021-11", "2021-12", "2022-01", "2022-02"]


def test_published_months() -> None:
    data = json.loads((DATA / "monthly.json").read_text())
    assert set(data["exports"]) == set(PARTNERS)
    for groups in data["exports"].values():
        assert len(groups) == 6
        assert all(len(values) == len(data["months"]) and min(values) >= 0 for values in groups)


def test_published_arrivals() -> None:
    data = json.loads((DATA / "arrivals.json").read_text())
    for shares in data["arrived"].values():
        assert len(shares) == len(data["years"])
        assert all(share is None or 0 < share < 2.5 for share in shares)
