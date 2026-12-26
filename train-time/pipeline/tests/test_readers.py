"""The readers of timetables: notes about days, printed tables, names, and the common format."""

import zipfile
from datetime import date
from pathlib import Path

import pytest

from traintime import emilia, gtfs, names, pdf
from traintime.pdf import Column, Span, Stop
from traintime.runs_on import UnreadableNoteError, runs_on, skipped
from traintime.timetable import Call, Problems, in_order

WEDNESDAY = date(2027, 3, 10)


@pytest.mark.parametrize(
    ("note", "runs"),
    [
        ("Servizio di Trenitalia Tper", True),
        ("Si effettua nei lavorativi.", True),
        ("Si effettua nei festivi.", False),
        ("Si effettua il sabato.", False),
        ("Si effettua dal lunedì al venerdì.", True),
        ("Sospeso nei festivi.", True),
        ("Sospeso dal 1/3 al 31/3.", False),
        ("Si effettua fino al 23/12 e dal 7/1. Sospeso nei festivi.", True),
        ("Si effettua fino al 23/12.", False),
        ("Si effettua nei lavorativi escluso il sabato. Sospeso il 10/3.", False),
    ],
)
def test_notes_say_whether_a_train_runs(note: str, runs: bool) -> None:
    assert runs_on(note, WEDNESDAY) is runs


def test_weekday_notes_follow_the_calendar() -> None:
    note = "Si effettua nei lavorativi escluso il sabato."
    assert [runs_on(note, date(2027, 3, 8 + k)) for k in range(7)] == [True] * 5 + [False] * 2
    assert not runs_on(note, date(2027, 6, 2))  # a Wednesday, and a holiday


def test_an_unknown_note_about_days_is_not_guessed() -> None:
    with pytest.raises(UnreadableNoteError):
        runs_on("Si effettua nei giorni di mercato.", WEDNESDAY)


def test_a_note_can_limit_one_stop_to_some_days() -> None:
    assert skipped("Ferma a Misano Adriatico dal 30/5.", WEDNESDAY) == ["Misano Adriatico"]
    assert skipped("Ferma a Riminifiera dal 21/2 al 23/2, dal 10/3 al 12/3 e il 27/5.", WEDNESDAY) == []
    assert skipped("Ferma a Ora Auer il sabato e la domenica nonché dal 19/12 al 6/1.", WEDNESDAY) == [
        "Ora Auer"
    ]


def word(text: str, x: float, y: float, font: str = "ArialMT") -> Span:
    return Span(text, font, x, x + 20, y)


def test_a_printed_table_becomes_columns() -> None:
    page = [
        word("Km", 0, 100),
        word("11501", 150, 80),
        word("11503", 200, 80),
        word("2", 150, 90, "Infotra2"),
        word("Bologna Centrale", 30, 120),
        word("Imola", 30, 130),
        word("08.00", 160, 120),
        word("08.25", 160, 130),
        word("23.50", 210, 120),
        word("00.15", 210, 130),
        word("09.00", 160, 140, "Arial-ItalicMT"),  # another train's
    ]
    ((head, end),) = pdf.tables(page)
    first, second = pdf.read_table(page, head, end, {"2": "Sospeso il 10/3."}, Problems())
    assert first.number == "11501"
    assert first.notes == ["Sospeso il 10/3."]
    assert first.stops == {"Bologna Centrale": Stop(leave=480), "Imola": Stop(leave=505)}
    assert emilia.timed(second)["Imola"][0] == 1440 + 15


def test_a_train_printed_in_two_tables_is_one_train() -> None:
    places = emilia.gazetteer([("Bologna", 44.5, 11.3), ("Imola", 44.3, 11.7), ("Rimini", 44.0, 12.5)])
    columns = [
        Column("11501", {"Bologna": Stop(leave=480), "Imola": Stop(arrive=505)}),
        Column("11501", {"Imola": Stop(leave=507), "Rimini": Stop(arrive=560)}),
        Column("2130", {"Bologna": Stop(leave=480), "Rimini": Stop(arrive=560)}),
    ]
    (train,) = emilia.trains(columns, {"2130"}, places, Problems())
    assert [(call.name, call.arrive, call.leave) for call in train.calls] == [
        ("Bologna", 480, 480),
        ("Imola", 505, 507),
        ("Rimini", 560, 560),
    ]


def test_spellings_of_a_station_share_a_key() -> None:
    assert emilia.key("Sant'Ilario d'Enza") == emilia.key("S. ILARIO D'ENZA")
    assert emilia.key("Forlì") == emilia.key("FORLI'")
    assert emilia.key("Rimini") != emilia.key("Riccione")


@pytest.mark.parametrize(
    ("raw", "shown"),
    [
        ("ROMA TERMINI", "Roma Termini"),
        ("L'AQUILA", "L'Aquila"),
        ("S.BENEDETTO DEL TRONTO", "S. Benedetto del Tronto"),
        ("PERUGIA UNIVERSITA'", "Perugia Università"),
        ("VILLANOVA D'ASTI", "Villanova d'Asti"),
        ("ALI' TERME", "Alì Terme"),
        ("Bisuschio Viggiu'", "Bisuschio Viggiù"),
        ("Milano Cadorna", "Milano Cadorna"),
    ],
)
def test_names_are_written_as_a_reader_expects(raw: str, shown: str) -> None:
    assert names.tidy(raw) == shown


def test_times_never_go_back() -> None:
    problems = Problems()
    calls = [Call("A", 0, 0, 10, 8), Call("B", 0, 0, 9, 9), Call("C", 0, 0, 20, 21)]
    kept = in_order(calls, problems)
    assert [(call.name, call.leave) for call in kept] == [("A", 10), ("C", 21)]
    assert sum(problems.counts.values()) == 1


def test_gtfs_keeps_the_day_and_the_railway(tmp_path: Path) -> None:
    tables = {
        "routes": "route_id,route_type,route_short_name\nR,2,REG\nB,3,BUS\nT,3,City bus\n",
        "calendar": f"service_id,{','.join(gtfs.WEEKDAYS)},start_date,end_date\n"
        "week,1,1,1,1,1,0,0,20270101,20271231\nsunday,0,0,0,0,0,0,1,20270101,20271231\n",
        "calendar_dates": "service_id,date,exception_type\nextra,20270310,1\n",
        "trips": "route_id,service_id,trip_id,trip_short_name\n"
        "R,week,1,101\nR,sunday,2,102\nB,extra,3,103\nT,week,4,104\n",
        "stops": "stop_id,stop_name,stop_lat,stop_lon\na,A,45,9\nb,B,45.1,9\n",
        "stop_times": "trip_id,arrival_time,departure_time,stop_id,stop_sequence\n"
        + "".join(f"{k},08:10:30,08:11:00,b,10\n{k},08:00:00,08:00:00,a,9\n" for k in range(1, 5)),
    }
    path = tmp_path / "feed.zip"
    with zipfile.ZipFile(path, "w") as archive:
        for name, content in tables.items():
            archive.writestr(f"{name}.txt", content)
    found = {train.number: train for train in gtfs.read(path, "test", WEDNESDAY, {"BUS"}, Problems())}
    assert set(found) == {"101", "103"}
    assert found["103"].bus and not found["101"].bus
    assert [(call.name, call.arrive) for call in found["101"].calls] == [("A", 480), ("B", 491)]
