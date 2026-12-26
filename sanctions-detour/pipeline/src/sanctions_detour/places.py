"""From BACI's countries to the shapes in website/boundaries/world.topo.json.

BACI's country file gives each number an ISO code, and the shapes use the same
codes. Only the exceptions are listed here.
"""

# "Other Asia, not elsewhere specified". The UN names no Taiwan, and CEPII
# calls this category a reliable proxy for it.
SPECIAL = {"S19": "TWN"}

# Trade with places that have no shape of their own, such as Gibraltar.
ELSEWHERE = "OTH"


def shape_of(iso3: str, shapes: frozenset[str]) -> str:
    """The shape that stands for a BACI country."""
    code = SPECIAL.get(iso3, iso3)
    return code if code in shapes else ELSEWHERE
