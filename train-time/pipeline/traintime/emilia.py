"""Turns the columns read from the Emilia-Romagna PDF into trains.

The PDF gives names, not places, so each printed name is looked up in the
stations of the data files, then in Trainline's list of European stations.
"""

import csv
import re
import unicodedata
from collections.abc import Iterable
from pathlib import Path

from traintime.pdf import Column
from traintime.timetable import Call, Problems, Train, in_order

type Place = tuple[str, float, float]

PRINTED = {
    "Barco": "Barco F.C.",
    "Bazzano (BO)": "Bazzano (Emilia-Romagna)",
    "Bibbiano v. Monti": "Bibbiano Via Monti",
    "Bologna C.le Autostazione": "Bologna Autostazione Centrale",
    "Budrio stazione": "Budrio",
    "Casalecchio Ceretolo": "Ceretolo",
    "Casalecchio Palasport": "Casalecchio Garibaldi Palasport",
    "Castelbolognese-Riolo T.": "Castelbolognese",
    "Castelfranco d'Emilia": "Castelfranco Emilia",
    "Cattolica-Gabicce": "Cattolica S.Giovanni Gabicce",
    "Cervia-Milano M.ma": "Cervia-Milano Marittima",
    "Falconara M.ma": "Falconara Marittima",
    "Genova P. Principe": "Genova Piazza Principe",
    "Modena p. Manzoni": "Modena Piazza Manzoni",
    "Monzuno-Vado": "Monzuno",
    "Musiano-Pian di M.": "Musiano-Pian di Macina",
    "Reggio E. S.Lazzaro": "Reggio San Lazzaro",
    "Reggio Mediopadana": "Reggio Emilia AV",
    "Rovereto-S.V.-Medelana": "Rovereto-San Vito-Medelana",
    "S. Arcangelo di Romagna": "Santarcangelo di Romagna",
    "S.Benedetto S.-C.P.": "S.Benedetto Sambro-Castiglione-P.",
    "Savignano Centro": "Savignano Comune",
    "Verona P.N.": "Verona Porta Nuova",
    "Vernio-Montepiano-Cantag.": "Vernio Montepiano Cantagallo",
}
"""Shortened names whose full form cannot be guessed by a rule."""


AMBIGUOUS = {"Piazzola", "S. Giovanni"}
"""Small stops whose names Trainline's list gives to places elsewhere in Italy. They are left out."""


def key(name: str) -> str:
    """A name reduced to what spellings share: "Sant'Ilario d'Enza" and "S. ILARIO D'ENZA" agree."""
    plain = unicodedata.normalize("NFKD", name.lower().replace("\u2019", "'"))
    plain = plain.encode("ascii", "ignore").decode()
    plain = re.sub(r"\b(?:san|santo|santa|sant')(?=\s|\b)", "s", plain)
    plain = plain.replace("c.le", "centrale")
    return re.sub(r"[^a-z0-9]", "", plain)


def trainline(path: Path) -> list[Place]:
    with path.open(encoding="utf-8") as file:
        return [
            (row["name"], float(row["latitude"]), float(row["longitude"]))
            for row in csv.DictReader(file, delimiter=";")
            if row["country"] == "IT" and row["latitude"]
        ]


def gazetteer(*lists: Iterable[Place]) -> dict[str, Place]:
    """Places by the key of their name. Earlier lists win."""
    found: dict[str, Place] = {}
    for places in lists:
        for place in places:
            found.setdefault(key(place[0]), place)
    return found


def timed(column: Column) -> dict[str, tuple[int, int, bool, bool]]:
    """Arrival and departure at each stop. Times below the one above belong to the next day."""
    found = {}
    late = before = 0
    for name, stop in column.stops.items():
        moments = [moment for moment in (stop.arrive, stop.leave) if moment is not None]
        if not name or not moments:
            continue
        dated = []
        for moment in moments:
            if moment + late < before - 720:
                late += 1440
            before = moment + late
            dated.append(before)
        found[name] = (dated[0], dated[-1], stop.board, stop.alight)
    return found


def trains(
    columns: list[Column], elsewhere: set[str], places: dict[str, Place], problems: Problems
) -> list[Train]:
    """One train per number, put together from every table that prints a part of it.

    Trains that a data file already has, on this day or another, are left to it.
    """
    parts: dict[str, dict[str, tuple[int, int, bool, bool]]] = {}
    for column in columns:
        if column.number in elsewhere:
            continue
        stops = parts.setdefault(column.number, {})
        for name, times in timed(column).items():
            if name in stops:
                # One table may show the arrival only, another the departure too.
                arrive, leave, board, alight = stops[name]
                times = (min(arrive, times[0]), max(leave, times[1]), board, alight)
            stops[name] = times
    found = []
    for number, stops in parts.items():
        calls = []
        for name, (arrive, leave, board, alight) in sorted(stops.items(), key=lambda item: item[1][:2]):
            place = None if name in AMBIGUOUS else places.get(key(PRINTED.get(name, name)))
            if place is None:
                problems.add(f"PDF station without a place: {name}")
                continue
            calls.append(Call(*place, arrive, leave, board, alight))
        if len(calls) > 1:
            found.append(Train("emilia", number, in_order(calls, problems), number[0].isalpha()))
    return found
