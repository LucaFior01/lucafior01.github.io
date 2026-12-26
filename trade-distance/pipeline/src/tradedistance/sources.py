"""Download the two CEPII files and reduce them to one row per pair of countries and year."""

import csv
import io
import tempfile
import zipfile
from pathlib import Path

import duckdb
import httpx

BASE = "https://www.cepii.fr/DATA_DOWNLOAD"
BACI_VERSION = "202601"
BACI_URL = f"{BASE}/baci/data/BACI_HS92_V{BACI_VERSION}.zip"
GRAVITY_VERSION = "202211"
GRAVITY_URL = f"{BASE}/gravity/data/Gravity_csv_V{GRAVITY_VERSION}.zip"

ROOT = Path(__file__).resolve().parents[3]  # maps/trade-distance
RAW = ROOT / "raw"
DATA = ROOT / "data"
CODES = Path(__file__).with_name("baci_codes.csv")

# 2024 is in the file, but with 7% fewer pairs of countries than 2023: not all have reported.
YEARS = tuple(range(1995, 2024))
FUEL = 27  # chapter 27: coal, oil, gas and what is made from them, and electricity
GOLD = 71  # chapter 71: gold, gems and jewellery
DISTANCE_YEAR = 2020  # weighted by where people live, so it moves a little: half the pairs < 0.1%


def shape_of_code() -> dict[int, str]:
    """BACI's country codes and the shape of the world map each belongs to."""
    with CODES.open(encoding="utf-8") as file:
        return {int(row["baci_code"]): row["shape"] for row in csv.DictReader(file)}


def download(url: str, path: Path) -> None:
    if path.exists():
        return
    path.parent.mkdir(parents=True, exist_ok=True)
    part = path.with_suffix(".part")
    with httpx.stream("GET", url, follow_redirects=True, timeout=60) as response:
        response.raise_for_status()
        with part.open("wb") as file:
            for chunk in response.iter_bytes(1 << 20):
                file.write(chunk)
    part.rename(path)


def fetch() -> None:
    """2.6 GB. Each file is downloaded once."""
    download(BACI_URL, RAW / "baci.zip")
    download(GRAVITY_URL, RAW / "gravity.zip")


def reduce() -> None:
    """Write raw/pairs.parquet and raw/distance.parquet.

    It needs 1.5 GB of disk while it runs."""
    database = duckdb.connect()
    codes = shape_of_code()
    database.execute("create table shapes (code int, shape varchar)")
    database.executemany("insert into shapes values (?, ?)", list(codes.items()))
    database.execute(
        "create table pairs (year int, o varchar, d varchar, total double, fuel double)"
    )
    with zipfile.ZipFile(RAW / "baci.zip") as archive, tempfile.TemporaryDirectory(dir=RAW) as tmp:
        listed = archive.read(f"country_codes_V{BACI_VERSION}.csv").decode("utf-8")
        known = {int(row["country_code"]) for row in csv.DictReader(io.StringIO(listed))}
        if known != set(codes):
            raise ValueError(f"baci_codes.csv is out of date: {sorted(known ^ set(codes))}")
        for year in YEARS:
            file = archive.extract(f"BACI_HS92_Y{year}_V{BACI_VERSION}.csv", tmp)
            # t: year, i: exporter, j: importer, k: product, v: thousands of dollars, q: tonnes
            database.execute(
                """
                insert into pairs
                select t, o.shape, d.shape, sum(v), coalesce(sum(v) filter (k // 10000 = ?), 0)
                from read_csv(?, header = true, auto_detect = false, delim = ',', columns = {
                    't': 'INT', 'i': 'INT', 'j': 'INT', 'k': 'INT', 'v': 'DOUBLE', 'q': 'VARCHAR'})
                join shapes o on o.code = i join shapes d on d.code = j
                where k // 10000 <> ? and o.shape <> '' and d.shape <> '' and o.shape <> d.shape
                group by all
                """,
                [FUEL, file, GOLD],
            )
            Path(file).unlink()
    database.execute(f"copy pairs to '{RAW / 'pairs.parquet'}'")

    with (
        zipfile.ZipFile(RAW / "gravity.zip") as archive,
        tempfile.TemporaryDirectory(dir=RAW) as tmp,
    ):
        file = archive.extract(f"Gravity_V{GRAVITY_VERSION}.csv", tmp)
        database.execute(
            f"""
            copy (
                select iso3_o o, iso3_d d, max(distw_harmonic) km
                from read_csv(?, nullstr = ['NA', ''], sample_size = 200000)
                where year = ? and country_exists_o = 1 and country_exists_d = 1
                  and iso3_o <> iso3_d and distw_harmonic is not null
                group by all
            ) to '{RAW / "distance.parquet"}'
            """,
            [file, DISTANCE_YEAR],
        )
