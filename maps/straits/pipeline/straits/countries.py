"""What we have to know about countries that no source file says."""

# The country whose ports a country without a coast mostly ships through. These
# are our choices of the best-known corridor, and the page says so.
GATEWAYS = {
    "AFG": "PAK", "ARM": "GEO", "AUT": "SVN", "AZE": "GEO", "BDI": "TZA", "BFA": "CIV", "BLR": "RUS",
    "BOL": "CHL", "BTN": "IND", "BWA": "ZAF", "CAF": "CMR", "CHE": "NLD", "CZE": "DEU", "ETH": "DJI",
    "HUN": "SVN", "KAZ": "RUS", "KGZ": "CHN", "LAO": "THA", "LSO": "ZAF", "LUX": "BEL", "MDA": "ROU",
    "MKD": "GRC", "MLI": "SEN", "MNG": "CHN", "MWI": "MOZ", "NER": "BEN", "NPL": "IND", "PRY": "ARG",
    "RWA": "TZA", "SRB": "MNE", "SSD": "KEN", "SVK": "SVN", "SWZ": "ZAF", "TCD": "CMR", "TJK": "IRN",
    "TKM": "IRN", "UGA": "KEN", "UZB": "IRN", "ZMB": "TZA", "ZWE": "MOZ",
}  # fmt: skip

# Land borders that goods hardly cross: the two Koreas, and the Darien gap.
CLOSED_BORDERS = {frozenset(("KOR", "PRK")), frozenset(("COL", "PAN"))}

# BACI has no Taiwan by name, only "Other Asia, not elsewhere specified".
BACI_CODES = {490: "TWN"}
