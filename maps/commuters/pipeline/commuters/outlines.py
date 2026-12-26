"""Writes the towns' outlines, data/towns.topo.json. Italy by train time reads them too.

uv run python -m commuters.outlines
"""

from commuters.sources import read_towns, write_outlines

if __name__ == "__main__":
    towns = read_towns()
    write_outlines(dict(zip(towns.codes, towns.names, strict=True)))
