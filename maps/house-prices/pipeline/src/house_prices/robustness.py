"""How much does the map depend on the rule used to average a town's zones?"""

from collections.abc import Sequence
from statistics import correlation

from house_prices.mef import Income
from house_prices.omi import Zone
from house_prices.towns import centre_only, every_zone, match, no_rural

RULES = {"no rural zones": no_rural, "all zones": every_zone, "centre only": centre_only}


def compare(zones: Sequence[Zone], incomes: Sequence[Income]) -> dict[str, float]:
    """Rank correlation of each rule with the map's own: 1 means the same ranking."""
    years = {
        label: {town.istat: town.years for town in match(zones, incomes, rule).towns}
        for label, rule in RULES.items()
    }
    base = years["no rural zones"]
    return {
        label: correlation(list(base.values()), [other[k] for k in base], method="ranked")
        for label, other in years.items()
    }
