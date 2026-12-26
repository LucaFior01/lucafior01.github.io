"""Reads the printed timetable of Emilia-Romagna, a PDF whose tables hold real text.

Each table has one column per train and one row per station. Above a column stand
the train's number and the numbers of its notes. The notes are beside the table.
"""

import re
from collections import defaultdict
from collections.abc import Iterator
from dataclasses import dataclass, field
from datetime import date
from itertools import pairwise
from pathlib import Path

import pymupdf

from traintime.runs_on import UnreadableNoteError, runs_on, skipped
from traintime.timetable import Problems

NUMBER = re.compile(r"[A-Z]{0,2}\d{3,6}[A-Z]?")
TIME = re.compile(r"\d\d\.\d\d")
NOTE_DIGITS = {ord("!") + digit: str(digit) for digit in range(10)}
"""In the notes' font, numbers above 9 are written with ! for 0, " for 1 and so on."""
NOT_ON_A_WEDNESDAY = {("LogoFS", ";"), ("LogoFS", "9"), ("infotra1", "Z"), ("infotra1", "X")}
"""Signs beside a train's first time: holidays only, or Saturdays and holidays only."""
FIRST_PAGE = 13
"""The pages before it explain the signs, with an invented table."""
BOARD_ONLY, ALIGHT_ONLY = ("infotra1", "!"), ("infotra1", '"')


@dataclass(frozen=True)
class Span:
    """A piece of text in one font. `x` is its centre, `y` its base line."""

    text: str
    font: str
    left: float
    right: float
    y: float

    @property
    def x(self) -> float:
        return (self.left + self.right) / 2

    @property
    def sign(self) -> tuple[str, str]:
        return self.font, self.text


@dataclass
class Stop:
    arrive: int | None = None
    leave: int | None = None
    board: bool = True
    alight: bool = True


@dataclass
class Column:
    """One train in one table. Names are as printed."""

    number: str
    stops: dict[str, Stop] = field(default_factory=dict)
    notes: list[str] = field(default_factory=list)
    runs: bool = True

    @property
    def bus(self) -> bool:
        return self.number.startswith("B")


def spans(page: pymupdf.Page) -> list[Span]:
    found = []
    for block in page.get_text("dict")["blocks"]:  # type: ignore[no-untyped-call]
        for line in block.get("lines", []):
            for piece in line["spans"]:
                text = piece["text"].strip()
                if text:
                    left, _, right, bottom = piece["bbox"]
                    font = piece["font"].rpartition("+")[2]
                    # Baselines differ a little between fonts of one row; the origin does not.
                    found.append(Span(text, font, left, right, piece["origin"][1]))
                    assert bottom >= piece["origin"][1]
    return found


def note_number(text: str) -> str:
    return text.translate(NOTE_DIGITS)


type Notes = dict[str, str]
"""Notes by their number or letter: {"2": "Servizio di Trenitalia Tper"}."""


def notes_beside(page: list[Span], left: float, right: float) -> list[tuple[float, Notes]]:
    """The notes left or right of the tables, from the top. A number seen twice starts a new list."""
    side = [span for span in page if span.right < left or span.left > right]
    side = [span for span in side if span.text not in {"·", "|"} and not TIME.fullmatch(span.text)]
    side.sort(key=lambda span: span.y)
    rows: list[list[Span]] = []
    for span in side:
        if rows and abs(rows[-1][0].y - span.y) < 2.5:
            rows[-1].append(span)
        else:
            rows.append([span])
    lists: list[tuple[float, Notes]] = [(0.0, {})]
    current = None
    for row in rows:
        for span in sorted(row, key=lambda span: span.left):
            numbered = span.font == "Infotra2" and re.fullmatch(r"\d|[!-*]{2,3}", span.text)
            if numbered or span.font == "FontTimeNotes":
                current = note_number(span.text) if numbered else span.text
                if current in lists[-1][1]:
                    lists.append((span.y, {}))
                lists[-1][1][current] = ""
            elif current is not None and span.font.startswith("Arial"):
                notes = lists[-1][1]
                before = notes[current]
                hyphen = before.endswith("-")
                notes[current] = before[:-1] + span.text if hyphen else f"{before} {span.text}".strip()
    return lists


def notes_on(page: list[Span]) -> list[tuple[float, Notes]]:
    heads = [(head, headers_of(page, head)) for head, _ in tables(page)]
    heads = [(head, headers) for head, headers in heads if headers]
    if not heads:
        return [(0.0, {})]
    left = min(head.left for head, _ in heads) - 4
    return notes_beside(page, left, max(headers[-1].x for _, headers in heads) + 13)


def notes_for(head: Span, own: list[tuple[float, Notes]], facing: list[tuple[float, Notes]]) -> Notes:
    """The notes of one table. A number missing on its page is explained on the facing one."""
    near = [notes for start, notes in own if start < head.y + 40]
    return facing[-1][1] | near[-1]


def tables(page: list[Span]) -> Iterator[tuple[Span, float]]:
    """The word "Km" at the head of each table, and where that table ends."""
    heads = sorted((span for span in page if span.text == "Km"), key=lambda span: span.y)
    for head in heads:
        below = [other.y for other in heads if other.y > head.y + 5 and abs(other.left - head.left) < 5]
        yield head, min(below, default=10_000) - 26


def station_name(row: list[Span]) -> tuple[str, bool]:
    """The station of a row, and whether the row holds arrivals (a small "a" at its end)."""
    words = [span.text for span in sorted(row, key=lambda span: span.left) if span.font.startswith("Arial")]
    name = " ".join(words)
    # Before the name can stand the distance, after it the numbers of other tables.
    tail = re.search(r"(?: a| [\d-]+)+$", name)
    arrival = tail is not None and " a" in tail[0]
    return re.sub(r"^\d+ ", "", name[: tail.start()] if tail else name).strip(), arrival


def headers_of(page: list[Span], head: Span) -> list[Span]:
    """The train numbers above a table, from left to right."""
    return sorted(
        (
            span
            for span in page
            if head.y - 40 < span.y < head.y - 4
            and span.left > head.right + 20
            and span.font.startswith("Arial")
            and NUMBER.fullmatch(span.text)
        ),
        key=lambda span: span.x,
    )


def read_table(
    page: list[Span], head: Span, end: float, notes: dict[str, str], problems: Problems
) -> list[Column]:
    headers = headers_of(page, head)
    if not headers:
        return []
    gaps = [(a.x + b.x) / 2 for a, b in pairwise(headers)]
    edges = [headers[0].x - 17, *gaps, headers[-1].x + 17]
    body = [span for span in page if head.y + 3 < span.y < end]
    labels: dict[int, list[Span]] = defaultdict(list)
    for span in body:
        # A fast train has its brand written down its column, one capital a row.
        brand = len(span.text) == 1 and span.text.isupper() and span.left > headers[0].x - 22
        if (
            head.right < span.left
            and span.right < headers[0].x + 3
            and not (brand or TIME.fullmatch(span.text))
        ):
            labels[round(span.y)].append(span)
    columns = []
    for header, low, high in zip(headers, edges, edges[1:], strict=False):
        inside = [span for span in body if low - 2 < span.left and span.x < high + 6]
        times = [
            span
            for span in inside
            # Italic times belong to other trains, reached by changing.
            if TIME.fullmatch(span.text) and "Italic" not in span.font and abs(span.x - header.x - 10) < 14
        ]
        if not times:
            continue
        column = Column(header.text)
        refs = [
            note_number(span.text)
            for span in page
            if span.font == "Infotra2" and header.y < span.y < head.y - 2 and low < span.x < high
        ]
        for ref in refs:
            if not ref.isdigit():
                continue
            if ref in notes:
                column.notes.append(notes[ref])
            else:
                problems.add("PDF note not found beside its table")
        times.sort(key=lambda span: span.y)
        for order, time in enumerate(times):
            row = min(labels, key=lambda y: abs(y - time.y), default=None)
            if row is None or abs(row - time.y) > 2.5:
                problems.add("PDF time without a station")
                continue
            name, arrival = station_name(labels[row])
            signs = {
                span.sign: span
                for span in inside
                if abs(span.y - time.y) < 3 and 0 <= time.left - span.right < 14
            }
            if order == 0 and NOT_ON_A_WEDNESDAY & set(signs):
                column.runs = False
            for font, text in signs:
                # A letter can name another station: "Milano Centrale" printed, Lambrate meant.
                if font == "FontTimeNotes" and text in notes:
                    other = notes[text].rstrip(";. ")
                    if other and not other.startswith("Fermata"):
                        name = other
            stop = column.stops.setdefault(name, Stop())
            moment = int(time.text[:2]) * 60 + int(time.text[3:])
            if arrival:
                stop.arrive = moment
            else:
                stop.leave = moment
            stop.alight = stop.alight and BOARD_ONLY not in signs
            stop.board = stop.board and ALIGHT_ONLY not in signs
        columns.append(column)
    return columns


def read(path: Path, day: date, problems: Problems) -> list[Column]:
    """Every column that runs on the day. Two facing pages share their notes."""
    kept = []
    with pymupdf.open(path) as document:  # type: ignore[no-untyped-call]
        pages = [spans(page) if page.number >= FIRST_PAGE else [] for page in document]
    for left in range(0, len(pages), 2):
        facing = pages[left : left + 2]
        beside = [notes_on(page) for page in facing]
        for page, own, other in zip(facing, beside, beside[::-1], strict=True):
            for head, end in tables(page):
                for column in read_table(page, head, end, notes_for(head, own, other), problems):
                    for note in column.notes:
                        try:
                            column.runs = column.runs and runs_on(note, day)
                            for station in skipped(note, day):
                                if column.stops.pop(station, None) is None:
                                    problems.add(f"PDF note on a stop the table lacks: {station}")
                        except UnreadableNoteError as error:
                            problems.add(f"PDF note not understood: {error}")
                    if column.runs:
                        kept.append(column)
    return kept
