"""Where each timetable comes from, and the day read from it."""

import shutil
import urllib.request
from dataclasses import dataclass
from datetime import date
from pathlib import Path

RAW = Path(__file__).resolve().parents[2] / "raw"
DAY = date(2027, 3, 10)
"""A Wednesday without large works. Late January has some on the line from Rome to Naples."""

ARCHIVE = "https://www.cciss.it/nap/mmtis/public/api/v1/download/blob/Asset/{}/checkedResource"
GITHUB = "https://raw.githubusercontent.com/deryclem/{0}-gtfs/HEAD/gtfs-{0}.zip"


@dataclass(frozen=True)
class Source:
    name: str
    file: str
    url: str
    day: date = DAY
    """Files that end in December 2026 are read on an earlier Wednesday."""
    accept: str = "*/*"
    """The format to ask for, where the server offers several."""

    @property
    def path(self) -> Path:
        return RAW / self.file


TRENITALIA = Source("trenitalia", "trenitalia.zip", GITHUB.format("trenitalia"))
ITALO = Source("italo", "italo.zip", GITHUB.format("italo"))
TRENORD = Source(
    "trenord", "trenord.zip", "https://www.dati.lombardia.it/download/3z4k-mxz9/application%2Fzip"
)
ARST = Source(
    "arst",
    "arst.zip",
    "https://storage.googleapis.com/storage/v1/b/mdb-latest/o/"
    "it-sardegna-arst-spa-trasporti-regionali-della-sardegna-gtfs-895.zip?alt=media",
    date(2026, 10, 21),
)
NETEX = [
    Source("eav", "eav.xml.gz", ARCHIVE.format(1971690)),
    Source("ferrotramviaria", "ferrotramviaria.xml.gz", ARCHIVE.format(477050)),
    Source("gargano", "gargano.xml.gz", ARCHIVE.format(307477)),
    Source("fal", "fal.xml.gz", ARCHIVE.format(305982), date(2026, 10, 21)),
]
EMILIA = Source(
    "emilia",
    "emilia.pdf",
    "https://www.trenitalia.com/content/dam/trenitalia/allegati/info/orario-digitale/"
    "orari-regionali/Regionale_Emilia.pdf",
)
TRAINLINE = Source(
    "trainline",
    "trainline.csv",
    "https://raw.githubusercontent.com/trainline-eu/stations/master/stations.csv",
)
"""Coordinates for the stations that only the PDF names."""
POPULATION = Source(
    "population",
    "population.csv",
    "https://esploradati.istat.it/SDMXWS/rest/data/DF_DCSS_POPRES_SERIES_TV_1/"
    "A..RESPOP_AV.T.TOTAL.ALL.TOTAL.ALL.ALL",
    accept="application/vnd.sdmx.data+csv;version=1.0.0",
)
"""ISTAT's residents of every town, all years. The answer takes one to three minutes."""
BOUNDARIES = RAW / "Limiti01012022_g.zip"
"""ISTAT's outlines of 1 January 2022. Downloaded by hand: see the README."""

ALL = [TRENITALIA, ITALO, TRENORD, ARST, *NETEX, EMILIA, TRAINLINE, POPULATION]


def download() -> None:
    """Fetch what is missing. Delete a file from raw/ to fetch it again."""
    RAW.mkdir(exist_ok=True)
    for source in ALL:
        if source.path.exists():
            continue
        print("downloading", source.name)
        request = urllib.request.Request(
            source.url, headers={"User-Agent": "Mozilla/5.0", "Accept": source.accept}
        )
        partial = source.path.with_suffix(".partial")
        with urllib.request.urlopen(request, timeout=300) as answer, partial.open("wb") as file:
            shutil.copyfileobj(answer, file)
        partial.rename(source.path)


if __name__ == "__main__":
    download()
