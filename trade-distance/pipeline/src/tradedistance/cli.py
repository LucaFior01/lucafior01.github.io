"""tradedistance fetch | build"""

import sys

from tradedistance.build import build
from tradedistance.sources import fetch, reduce


def main() -> None:
    match sys.argv[1:]:
        case ["fetch"]:
            fetch()
            reduce()
        case ["build"]:
            build()
        case _:
            sys.exit("usage: tradedistance fetch | build")
