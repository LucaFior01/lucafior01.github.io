"""Reads a timetable in NeTEx, the XML format of the Italian national archive."""

import gzip
from collections.abc import Iterator
from datetime import date
from pathlib import Path
from xml.etree.ElementTree import Element, iterparse

from traintime.timetable import Call, Problems, Train, in_order

KEPT = {
    "ScheduledStopPoint",
    "UicOperatingPeriod",
    "DayTypeAssignment",
    "Line",
    "StopPointInJourneyPattern",
    "ServiceJourney",
}


def bare(tag: str) -> str:
    return tag.rpartition("}")[2]


def text(element: Element, *names: str) -> str | None:
    """The text of the first of these tags found inside, at any depth."""
    for name in names:
        for child in element.iter():
            if bare(child.tag) == name and child.text and child.text.strip():
                return child.text.strip()
    return None


def reference(element: Element, name: str) -> str | None:
    return next((child.get("ref") for child in element.iter() if bare(child.tag) == name), None)


def elements(path: Path) -> Iterator[tuple[str, Element]]:
    """Each element we need, once complete. The file is far larger than what is kept of it."""
    with gzip.open(path) as file:
        for _, element in iterparse(file):
            name = bare(element.tag)
            if name in KEPT:
                yield name, element
                element.clear()


def runs(period: Element, day: date) -> bool:
    """The archive writes a calendar as a row of 0 and 1, one for each day after the first."""
    start, bits = text(period, "FromDate"), text(period, "ValidDayBits")
    if start is None or bits is None:
        return False
    after = (day - date.fromisoformat(start[:10])).days
    return 0 <= after < len(bits) and bits[after] == "1"


def moment(passing: Element, kind: str) -> int | None:
    clock = text(passing, f"{kind}Time")
    if clock is None:
        return None
    return int(clock[:2]) * 60 + int(clock[3:5]) + 1440 * int(text(passing, f"{kind}DayOffset") or 0)


def read(path: Path, source: str, day: date, problems: Problems) -> list[Train]:
    places: dict[str, tuple[str, float, float]] = {}
    points: dict[str, str] = {}
    lines: dict[str, str | None] = {}
    open_periods: set[str | None] = set()
    assigned: list[tuple[str | None, str | None]] = []
    journeys: list[tuple[str, set[str | None], str | None, list[tuple[str, int | None, int | None]]]] = []
    for name, element in elements(path):
        key = element.get("id", "")
        if name == "ScheduledStopPoint":
            lat, lon = text(element, "Latitude"), text(element, "Longitude")
            if lat is not None and lon is not None:
                places[key] = (text(element, "Name", "ShortName") or key, float(lat), float(lon))
        elif name == "UicOperatingPeriod":
            if runs(element, day):
                open_periods.add(key)
        elif name == "DayTypeAssignment":
            period = reference(element, "OperatingPeriodRef") or reference(element, "UicOperatingPeriodRef")
            assigned.append((reference(element, "DayTypeRef"), period))
        elif name == "Line":
            lines[key] = text(element, "TransportMode")
        elif name == "StopPointInJourneyPattern":
            points[key] = reference(element, "ScheduledStopPointRef") or ""
        else:
            days = {child.get("ref") for child in element.iter() if bare(child.tag) == "DayTypeRef"}
            mode = text(element, "TransportMode") or lines.get(reference(element, "LineRef") or "")
            passings = [
                (
                    reference(child, "StopPointInJourneyPatternRef") or "",
                    moment(child, "Arrival"),
                    moment(child, "Departure"),
                )
                for child in element.iter()
                if bare(child.tag) == "TimetabledPassingTime"
            ]
            journeys.append((key, days, mode, passings))
    today = {kind for kind, period in assigned if period in open_periods}
    trains = []
    for key, days, mode, passings in journeys:
        if mode != "rail" or not days & today:
            continue
        calls = []
        for point, arrive, leave in passings:
            place = places.get(points.get(point, ""))
            first = arrive if arrive is not None else leave
            if place is None or first is None:
                problems.add("NeTEx stop without a place or a time")
                continue
            calls.append(Call(*place, first, leave if leave is not None else first))
        trains.append(Train(source, key, in_order(calls, problems)))
    return trains
