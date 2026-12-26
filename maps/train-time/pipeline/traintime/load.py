"""Reads every timetable for its day and returns one list of trains."""

import csv
import io
import zipfile
from dataclasses import replace

from traintime import emilia, gtfs, netex, pdf, sources
from traintime.timetable import Problems, Train

CORRECTED = {
    "Casalnuovo(new)": (40.9125, 14.3273),  # the file puts it in the sea near Capri
    "RASTIGNANO": (44.4432, 11.3575),  # the file puts it on the next station but one
}
"""Stations of Trenitalia's file that trains could only reach at impossible speed."""


def column(source: sources.Source, table: str, name: str) -> set[str]:
    with zipfile.ZipFile(source.path) as archive, archive.open(f"{table}.txt") as file:
        return {row[name] for row in csv.DictReader(io.TextIOWrapper(file, "utf-8-sig"))}


def stops(source: sources.Source) -> list[emilia.Place]:
    with zipfile.ZipFile(source.path) as archive, archive.open("stops.txt") as file:
        rows = list(csv.DictReader(io.TextIOWrapper(file, "utf-8-sig")))
    places = [(row["stop_name"].strip(), float(row["stop_lat"]), float(row["stop_lon"])) for row in rows]
    return [(name, *CORRECTED.get(name, (lat, lon))) for name, lat, lon in places]


def moved(trains: list[Train], places: dict[str, emilia.Place]) -> list[Train]:
    """The trains with their stops at these places, where one has the same name."""
    found = []
    for train in trains:
        calls = []
        for call in train.calls:
            name, lat, lon = places.get(emilia.key(call.name), (call.name, call.lat, call.lon))
            calls.append(replace(call, name=name, lat=lat, lon=lon))
        found.append(replace(train, calls=tuple(calls)))
    return found


def trains(problems: Problems) -> list[Train]:
    """Trains, and the buses that the railways run in place of trains."""
    files = [(sources.TRENITALIA, {"BUS"}), (sources.TRENORD, {"TN Bus"}), (sources.ARST, set[str]())]
    found = []
    for source, buses in files:
        found += gtfs.read(source.path, source.name, source.day, buses, problems)
    found = moved(found, {emilia.key(name): (name, *place) for name, place in CORRECTED.items()})
    # Italo's file puts Treviso five kilometres away, so its stops take Trenitalia's places.
    italo = gtfs.read(sources.ITALO.path, "italo", sources.ITALO.day, set(), problems)
    found += moved(italo, emilia.gazetteer(stops(sources.TRENITALIA)))
    for source in sources.NETEX:
        found += netex.read(source.path, source.name, source.day, problems)
    railways = (sources.TRENITALIA, sources.TRENORD)
    elsewhere = set[str]().union(*(column(source, "trips", "trip_short_name") for source in railways))
    places = emilia.gazetteer(
        *(stops(source) for source in railways), emilia.trainline(sources.TRAINLINE.path)
    )
    columns = pdf.read(sources.EMILIA.path, sources.EMILIA.day, problems)
    return found + emilia.trains(columns, elsewhere, places, problems)
