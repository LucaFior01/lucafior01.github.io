"""Decides from a printed note, in Italian, whether a train runs on a given day.

"Si effettua fino al 23/12 e dal 7/1. Sospeso nei festivi." reads: runs until 23
December and from 7 January, not on Sundays and holidays.
"""

import re
from datetime import date, timedelta

WEEK = ("lunedì", "martedì", "mercoledì", "giovedì", "venerdì", "sabato", "domenica")
HOLIDAYS = {(1, 1), (6, 1), (28, 3), (29, 3), (25, 4), (1, 5), (2, 6), (8, 12), (25, 12), (26, 12)}
"""Day and month, for the timetable from December 2026 to June 2027."""

NAME = "|".join(WEEK)
DAY = r"(\d{1,2})/(\d{1,2})"
TOKENS = {
    "span": rf"\bdal(?:la)? ({NAME}) al(?:la)? ({NAME})\b",
    "weekdays": r"\bnei (?:giorni )?lavorativi escluso il sabato\b",
    "eves": r"\bnei (?:giorni )?lavorativi pre-?festivi\b",
    "after": r"\bnei (?:giorni )?lavorativi post-?festivi\b",
    "working": r"\bnei (?:giorni )?lavorativi\b",
    "holidays": r"\bnei (?:giorni )?festivi\b",
    "named": rf"\b(?:il|la) ({NAME})\b",
    "between": rf"\bdal(?:l')? ?{DAY} al(?:l')? ?{DAY}",
    "until": rf"\bfino al(?:l')? ?{DAY}",
    "since": rf"\bdal(?:l')? ?{DAY}",
    "on": rf"\b(?:il|l') ?{DAY}",
}


class UnreadableNoteError(ValueError):
    """The note says something about days that this reader does not know."""


def is_holiday(day: date) -> bool:
    return day.weekday() == 6 or (day.day, day.month) in HOLIDAYS


def in_year(day: str, month: str) -> date:
    """The timetable starts in December 2026 and ends in June 2027."""
    return date(2026 if int(month) == 12 else 2027, int(month), int(day))


def clause_holds(clause: str, day: date) -> bool:
    """Days of the week and dates both restrict: "il sabato dal 2/1" needs both."""
    of_week: list[bool] = []
    of_year: list[bool] = []
    left = clause
    for kind, pattern in TOKENS.items():
        for match in re.finditer(pattern, left):
            got = match.groups()
            if kind == "span":
                first, last = WEEK.index(got[0]), WEEK.index(got[1])
                of_week.append((day.weekday() - first) % 7 <= (last - first) % 7)
            elif kind == "weekdays":
                of_week.append(day.weekday() < 5 and not is_holiday(day))
            elif kind == "eves":
                of_week.append(not is_holiday(day) and is_holiday(day + timedelta(1)))
            elif kind == "after":
                of_week.append(not is_holiday(day) and is_holiday(day - timedelta(1)))
            elif kind == "working":
                of_week.append(not is_holiday(day))
            elif kind == "holidays":
                of_week.append(is_holiday(day))
            elif kind == "named":
                of_week.append(day.weekday() == WEEK.index(got[0]))
            elif kind == "between":
                of_year.append(in_year(got[0], got[1]) <= day <= in_year(got[2], got[3]))
            elif kind == "until":
                of_year.append(day <= in_year(got[0], got[1]))
            elif kind == "since":
                of_year.append(day >= in_year(got[0], got[1]))
            else:
                of_year.append(day == in_year(got[0], got[1]))
        left = re.sub(pattern, " ", left)
    if re.sub(r"\b(?:e|ed)\b|[\s,.;]", "", left) or not (of_week or of_year):
        raise UnreadableNoteError(clause)
    return (any(of_week) or not of_week) and (any(of_year) or not of_year)


def runs_on(note: str, day: date) -> bool:
    """Whether a train with this note runs. A note that says nothing about days allows every day."""
    verdict = True
    for sentence in re.findall(r"(?:Si effettua|Sospeso) [^.]*", note):
        runs = sentence.startswith("Si effettua")
        body = sentence.removeprefix("Si effettua").removeprefix("Sospeso")
        holds = any(clause_holds(part, day) for part in re.split(r";| nonché ", body) if part.strip())
        verdict = verdict and (holds if runs else not holds)
    return verdict


def skipped(note: str, day: date) -> list[str]:
    """Stations printed in the table where the train does not stop that day.

    "Ferma a Misano Adriatico dal 30/5" reads: calls at Misano Adriatico from 30 May.
    """
    found = []
    for station, days in re.findall(r"\bFerma a (.+?) (?=(?:dal|il|la|fino|nei)\b)([^.]*)", note):
        if not any(clause_holds(part, day) for part in re.split(r";| nonché ", days) if part.strip()):
            found.append(station)
    return found
