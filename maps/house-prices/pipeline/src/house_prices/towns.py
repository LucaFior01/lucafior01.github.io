"""From zones to towns: average the prices and set them against incomes."""

from collections import defaultdict
from collections.abc import Callable, Iterable
from dataclasses import dataclass
from statistics import mean

from house_prices.mef import Income
from house_prices.omi import CENTRE, RURAL, Zone

HOME = 80  # square metres


@dataclass(frozen=True)
class Town:
    """One municipality on the map. Prices and rents are per square metre."""

    istat: str
    name: str
    province: str
    taxpayers: int
    income: float
    price: float
    cheapest: float
    dearest: float
    rent: float | None

    @property
    def years(self) -> float:
        """Years of one average income that an 80 m² home costs."""
        return self.price * HOME / self.income


Rule = Callable[[list[Zone]], list[Zone]]


def no_rural(found: list[Zone]) -> list[Zone]:
    """The rule the map uses: leave rural zones out, unless there is nothing else."""
    return [z for z in found if z.band != RURAL] or found


def every_zone(found: list[Zone]) -> list[Zone]:
    """Alternative rule: rural zones count too."""
    return found


def centre_only(found: list[Zone]) -> list[Zone]:
    """Alternative rule: only the centre, or every zone where OMI marks no centre."""
    return [z for z in found if z.band == CENTRE] or found


def by_town(zones: Iterable[Zone]) -> dict[str, list[Zone]]:
    """Group zones by cadastral code."""
    grouped: dict[str, list[Zone]] = defaultdict(list)
    for zone in zones:
        grouped[zone.town].append(zone)
    return dict(grouped)


@dataclass(frozen=True)
class Matched:
    """The towns on the map, and those in only one of the two files."""

    towns: list[Town]
    without_price: list[str]
    without_income: list[str]


def match(zones: Iterable[Zone], incomes: Iterable[Income], rule: Rule = no_rural) -> Matched:
    """Join the two files on the cadastral code. Nothing is dropped silently."""
    priced = by_town(zones)
    known = {income.town: income for income in incomes}
    towns = []
    for code, income in known.items():
        if code not in priced or income.average <= 0:
            continue
        used = rule(priced[code])
        rents = [z.rent for z in used if z.rent is not None]
        towns.append(
            Town(
                istat=income.istat,
                name=income.name,
                province=income.province,
                taxpayers=income.taxpayers,
                income=income.average,
                price=mean(z.price for z in used),
                cheapest=min(z.price for z in used),
                dearest=max(z.price for z in used),
                rent=mean(rents) if rents else None,
            )
        )
    shown = {town.istat for town in towns}
    return Matched(
        towns=sorted(towns, key=lambda town: town.istat),
        without_price=sorted(
            f"{i.name} ({i.town})" for i in known.values() if i.istat not in shown
        ),
        without_income=sorted(f"{z[0].name} ({c})" for c, z in priced.items() if c not in known),
    )
