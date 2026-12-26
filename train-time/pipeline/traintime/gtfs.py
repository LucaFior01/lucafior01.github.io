"""Reads a timetable in GTFS, the common format: a zip of comma-separated tables."""

import zipfile
from datetime import date
from pathlib import Path

import pandas as pd

from traintime.timetable import Call, Problems, Train, in_order

WEEKDAYS = ("monday", "tuesday", "wednesday", "thursday", "friday", "saturday", "sunday")
RAIL, BUS = "2", "3"
STOP = ("stop_name", "stop_lat", "stop_lon")
TIMES = ("trip_id", "stop_id", "arrival_time", "departure_time", "pickup_type", "drop_off_type")
FAST = {"FR", "FA", "FB", "IC", "ICN", "EC", "EN", "Italo"}


def minutes(text: str) -> int:
    """Whole minutes after midnight. Half a minute counts as one."""
    hours, mins, seconds = (int(part) for part in text.strip().split(":"))
    return hours * 60 + mins + (seconds >= 30)


def table(archive: zipfile.ZipFile, name: str) -> pd.DataFrame:
    with archive.open(f"{name}.txt") as file:
        return pd.read_csv(file, dtype=str, keep_default_na=False, encoding="utf-8-sig")


def running(archive: zipfile.ZipFile, day: date) -> set[str]:
    """The services that run on the day: the weekly pattern, then the exceptions."""
    stamp = day.strftime("%Y%m%d")
    services: set[str] = set()
    if "calendar.txt" in archive.namelist():
        weekly = table(archive, "calendar")
        valid = (weekly.start_date <= stamp) & (weekly.end_date >= stamp)
        services |= set(weekly.service_id[valid & (weekly[WEEKDAYS[day.weekday()]] == "1")])
    if "calendar_dates.txt" in archive.namelist():
        dates = table(archive, "calendar_dates")
        dates = dates[dates.date == stamp]
        services |= set(dates.service_id[dates.exception_type == "1"])
        services -= set(dates.service_id[dates.exception_type == "2"])
    return services


def read(path: Path, source: str, day: date, buses: set[str], problems: Problems) -> list[Train]:
    """The trains of one day, and the buses whose route name is in `buses`."""
    with zipfile.ZipFile(path) as archive:
        routes = table(archive, "routes").set_index("route_id")
        trips = table(archive, "trips")
        trips = trips[trips.service_id.isin(running(archive, day))]
        trips = trips.join(routes[["route_type", "route_short_name"]], on="route_id")
        replacement = (trips.route_type == BUS) & trips.route_short_name.isin(buses)
        trips = trips[(trips.route_type == RAIL) | replacement].set_index("trip_id")
        times = table(archive, "stop_times")
        times = times[times.trip_id.isin(trips.index)]
        stops = table(archive, "stops").set_index("stop_id")
    times = times.assign(order=times.stop_sequence.astype(int)).sort_values(["trip_id", "order"])
    for column in ("pickup_type", "drop_off_type"):
        if column not in times:
            times[column] = "0"
    place = {
        key: (name.strip(), float(lat), float(lon))
        for key, name, lat, lon in zip(stops.index, *(stops[c] for c in STOP), strict=True)
    }
    calls: dict[str, list[Call]] = {}
    for trip, stop, arrive, leave, board, alight in zip(*(times[c] for c in TIMES), strict=True):
        call = Call(*place[stop], minutes(arrive), minutes(leave), board != "1", alight != "1")
        calls.setdefault(trip, []).append(call)
    numbered = "trip_short_name" in trips
    number = dict(zip(trips.index, trips.trip_short_name if numbered else trips.index, strict=True))
    kind = dict(zip(trips.index, zip(trips.route_type, trips.route_short_name, strict=True), strict=True))
    return [
        Train(source, number[trip], in_order(made, problems), kind[trip][0] == BUS, kind[trip][1] in FAST)
        for trip, made in calls.items()
    ]
