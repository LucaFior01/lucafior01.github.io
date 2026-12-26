"""Calculates everything and writes the page's files into ../data/."""

import json
import pickle
import shutil
from dataclasses import dataclass
from pathlib import Path

import numpy as np
from numpy.typing import NDArray

from traintime import journeys, load, missing, names, sources, towns
from traintime.stations import Ints, Stations, join
from traintime.timetable import Problems, Train

DATA = Path(__file__).resolve().parents[2] / "data"
WORK = sources.RAW / "work.pkl"
"""Everything the checks need, so that they need not read the timetables again."""

LONGEST = 1440
MINUTES, CHANGES = 11, 4
"""Bits of each number: minutes first, then changes, then one for a replacement bus."""


def packed(minutes: Ints, trains: Ints, bus: Ints) -> NDArray[np.uint16]:
    """One 16-bit number per journey. All bits set means that there is none."""
    changes = np.maximum(trains, 1) - 1
    assert changes.max() < 1 << CHANGES
    value = minutes | changes << MINUTES | bus << (MINUTES + CHANGES)
    return np.where(minutes > LONGEST, journeys.NO_JOURNEY, value).astype("<u2")


def differences(table: NDArray[np.uint16]) -> NDArray[np.uint16]:
    """Each number less the one above it, and then less its left neighbour's difference.

    Neighbouring stations have similar times, so most results are near zero and
    the file compresses to half the size. Numbers wrap around at 65,536, so the
    two steps can be undone exactly.
    """
    above = np.diff(table, axis=0, prepend=np.uint16(0))
    return np.diff(above, axis=1, prepend=np.uint16(0)).astype("<u2")


@dataclass(frozen=True)
class Work:
    """Everything that the page's files and the checks need."""

    trains: list[Train]
    stations: Stations
    towns: towns.Towns
    used: Ints
    """The stations that some town uses. The three tables have a row and a column for each."""
    minutes: Ints
    count: Ints
    bus: Ints


def calculate() -> Work:
    problems = Problems()
    trains = load.trains(problems)
    for what, times in sorted(problems.counts.items()):
        print(f"{times:5} {what}")
    joined = join(trains)
    net = journeys.network(trains, joined)
    place = towns.assign(joined.table)
    used = np.unique(place.station[place.station >= 0])
    print(len(trains), "trains,", len(joined.table), "stations,", len(used), "used by towns")
    minutes, count, bus = (found[:, used].astype(np.int64) for found in journeys.fastest(net, used))
    return Work(trains, joined, place, used, minutes, count, bus)


def saved() -> Work:
    """The last calculation, to write the page's files again or to check a journey."""
    return Work(**pickle.loads(WORK.read_bytes()))


def write(work: Work) -> None:
    shutil.rmtree(DATA, ignore_errors=True)
    (DATA / "from").mkdir(parents=True)
    place = work.towns
    # Every station used is some town's own, so it has a town and a province.
    own = np.flatnonzero((place.kilometres == 0) & (place.station >= 0))
    home = {int(place.station[town]): int(town) for town in own}
    province = place.province[[home[station] for station in work.used.tolist()]]
    table = packed(work.minutes, work.count, work.bus)
    for code in np.unique(province):
        (DATA / "from" / f"{code}.bin").write_bytes(differences(table[province == code]).tobytes())
    index = {station: k for k, station in enumerate(work.used.tolist())}
    rows = work.stations.table.loc[work.used]
    about = {
        "day": sources.DAY.isoformat(),
        "change": journeys.CHANGE,
        "trains": sum(not train.bus for train in work.trains),
        "buses": sum(train.bus for train in work.trains),
        "stations": [
            [names.tidy(name), round(lon, 4), round(lat, 4), home[station], code]
            for name, lon, lat, station, code in zip(
                rows["name"].tolist(),
                rows["lon"].tolist(),
                rows["lat"].tolist(),
                work.used.tolist(),
                province.tolist(),
                strict=True,
            )
        ],
        "station": [index.get(station, -1) for station in place.station.tolist()],
        "away": np.round(place.kilometres, 1).tolist(),
        "residents": towns.residents(place.codes),
        "provinces": towns.provinces(),
        "withoutData": {
            place.codes[town]: int(place.without_data[town])
            for town in np.flatnonzero(place.without_data >= 0)
        },
        "lines": [{"en": en, "it": it} for en, it in missing.LINES],
    }
    (DATA / "stations.json").write_text(json.dumps(about, ensure_ascii=False, separators=(",", ":")), "utf-8")


def main() -> None:
    sources.download()
    work = calculate()
    WORK.write_bytes(pickle.dumps(vars(work)))
    write(work)


if __name__ == "__main__":
    main()
