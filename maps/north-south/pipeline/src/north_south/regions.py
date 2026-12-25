"""The 20 regions and the large areas, as each source names them."""

# ISTAT code: (name in Felice's table, Eurostat NUTS 2 codes). Trento and Bolzano are one region.
REGIONS: dict[str, tuple[str, tuple[str, ...]]] = {
    "01": ("Piedmont", ("ITC1",)),
    "02": ("Aosta Valley", ("ITC2",)),
    "03": ("Lombardy", ("ITC4",)),
    "04": ("Trentino-Alto A.", ("ITH1", "ITH2")),
    "05": ("Veneto", ("ITH3",)),
    "06": ("Friuli-Venezia G.", ("ITH4",)),
    "07": ("Liguria", ("ITC3",)),
    "08": ("Emilia-Romagna", ("ITH5",)),
    "09": ("Tuscany", ("ITI1",)),
    "10": ("Umbria", ("ITI2",)),
    "11": ("The Marches", ("ITI3",)),
    "12": ("Latium", ("ITI4",)),
    "13": ("Abruzzi", ("ITF1",)),
    "14": ("Molise", ("ITF2",)),
    "15": ("Campania", ("ITF3",)),
    "16": ("Apulia", ("ITF4",)),
    "17": ("Basilicata", ("ITF5",)),
    "18": ("Calabria", ("ITF6",)),
    "19": ("Sicily", ("ITG1",)),
    "20": ("Sardinia", ("ITG2",)),
}

# Area: (name in Felice's table, its regions).
AREAS: dict[str, tuple[str, tuple[str, ...]]] = {
    "NW": ("North-West", ("01", "02", "03", "07")),
    "NEC": ("North-Ea. & Cen.", ("04", "05", "06", "08", "09", "10", "11", "12")),
    "S": ("South & islands", ("13", "14", "15", "16", "17", "18", "19", "20")),
}
