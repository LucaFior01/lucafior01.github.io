"""The goods and the countries of the map.

The goods are the Common High Priority List of the EU, the United States, the United Kingdom and
Japan, in its six groups, as published by the UK government (Open Government Licence 3.0). The list
uses the 2022 edition of the customs codes, while BACI is used in its 2012 edition, so a few codes
are translated.
"""

# Code of the list (2022 edition) -> group.
LIST: dict[str, tuple[str, ...]] = {
    "1": ("854231", "854232", "854233", "854239"),
    "2": ("851762", "852691", "853221", "853224", "854800"),
    "3A": (
        *("847150", "850440", "851769", "852589", "852910", "852990", "853669", "853690"),
        *("854110", "854121", "854129", "854130", "854149", "854151", "854159", "854160"),
    ),
    "3B": (
        *("848210", "848220", "848230", "848250", "880730"),
        *("901310", "901380", "901420", "901480"),
    ),
    "4A": (
        *("847180", "848610", "848620", "848640", "853400", "854320"),
        *("902750", "903020", "903032", "903039", "903082"),
    ),
    "4B": ("845710", "845811", "845891", "845961", "846693"),
}

# Where the 2012 code differs. None: its old code also holds solar panels, so it is left out.
OLDER: dict[str, str | None] = {
    "854800": "854890",
    "852589": "852580",
    "854149": None,
    "854151": "854150",
    "854159": "854150",
    "880730": "880330",
}


def older(code: str) -> str | None:
    """The code in the 2012 edition."""
    return OLDER.get(code, code)


# 2012 code -> group: 48 codes.
GROUP_OF: dict[str, str] = {
    old: group for group, codes in LIST.items() for code in codes if (old := older(code))
}

# Eurostat uses the edition of each year, so it is asked for the old and the new codes together.
EUROSTAT_CODES: dict[str, str] = {
    **GROUP_OF,
    **{code: group for group, codes in LIST.items() for code in codes if code != "854149"},
}

EU = (
    *("AUT", "BEL", "BGR", "HRV", "CYP", "CZE", "DNK", "EST", "FIN"),
    *("FRA", "DEU", "GRC", "HUN", "IRL", "ITA", "LVA", "LTU", "LUX"),
    *("MLT", "NLD", "POL", "PRT", "ROU", "SVK", "SVN", "ESP", "SWE"),
)
# Countries that restrict sales of these goods to Russia. Singapore's limits are narrower, and it
# isn't here.
SANCTIONING = (
    *EU,
    *("GBR", "USA", "JPN", "KOR", "TWN", "CAN", "AUS", "NZL", "CHE"),
    *("LIE", "NOR", "ISL"),
)
RUSSIA = "RUS"
