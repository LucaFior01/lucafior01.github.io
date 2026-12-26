"""What every timetable is turned into: trains, each with the stops it makes on the chosen day."""

from dataclasses import dataclass, field, replace


@dataclass(frozen=True)
class Call:
    """A stop of one train. Times are minutes after midnight and can pass 1440."""

    name: str
    lat: float
    lon: float
    arrive: int
    leave: int
    board: bool = True
    alight: bool = True


@dataclass(frozen=True)
class Train:
    source: str
    number: str
    calls: tuple[Call, ...]
    bus: bool = False
    fast: bool = False
    """A long-distance train. Used only to choose a town's main station."""


@dataclass
class Problems:
    """Things a reader had to leave out, printed so that nothing is lost in silence."""

    counts: dict[str, int] = field(default_factory=dict)

    def add(self, what: str) -> None:
        self.counts[what] = self.counts.get(what, 0) + 1


def in_order(calls: list[Call], problems: Problems) -> tuple[Call, ...]:
    """The calls with times that never go back. One before its predecessor is dropped."""
    kept: list[Call] = []
    for call in calls:
        call = replace(call, leave=max(call.arrive, call.leave))
        if kept and call.arrive < kept[-1].leave:
            problems.add("stop earlier than the one before")
            continue
        kept.append(call)
    return tuple(kept)
