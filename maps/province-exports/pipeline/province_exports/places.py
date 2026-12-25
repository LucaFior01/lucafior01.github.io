"""Outlines of the 107 provinces of 2022 and of the 141 industrial districts of 2011."""

import json
import subprocess
import zipfile
from pathlib import Path

import geopandas as gpd
import pandas as pd

from province_exports.download import DATA, RAW
from province_exports.figures import plain

DISTRICT_LIST = "Elenco distretti industriali 2011.xls"
TOWN_LIST = "Raccordo comuni 2011_distretti 2011.xls"
SHARE = 0.25  # a district counts for a province that holds its main town or this share of its people
SMALL_WORDS = {"Del", "Della", "Dei", "Di", "De'", "Al", "D'Arda", "Nel"}
# The district list has the four short-lived Sardinian provinces, as numbered in 2011.
FORMER_CODES = {104: 90, 105: 91}
ENGLISH = {
    "Torino": "Turin",
    "Milano": "Milan",
    "Mantova": "Mantua",
    "Venezia": "Venice",
    "Padova": "Padua",
    "Genova": "Genoa",
    "Firenze": "Florence",
    "Roma": "Rome",
    "Napoli": "Naples",
    "Siracusa": "Syracuse",
    "Bolzano": "South Tyrol",
    "Aosta": "Aosta Valley",
}


def province_table() -> gpd.GeoDataFrame:
    return gpd.read_file(
        f"zip://{RAW / 'Limiti01012022_g.zip'}!Limiti01012022_g/ProvCM01012022_g/ProvCM01012022_g_WGS84.shp"
    )


def province_codes(table: pd.DataFrame) -> dict[str, str]:
    """From a province's name, letters only, to its code."""
    return {
        plain(str(name)): f"{int(code):03d}"
        for name, code in zip(table["DEN_UTS"], table["COD_PROV"], strict=True)
    }


def title(name: str) -> str:
    """REGGIO NELL'EMILIA is written Reggio nell'Emilia."""
    first, *rest = name.title().replace("Nell'E", "nell'E").split(" ")
    words = [word.lower() if word in SMALL_WORDS else word for word in rest]
    return " ".join([first, *words]).replace("d'arda", "d'Arda")


def districts() -> list[dict[str, object]]:
    """Every district with its speciality and the provinces it lies in, the main one first."""
    listed = read_excel("Elenco-distretti-industriali-2001-2011.zip", DISTRICT_LIST)
    towns = read_excel("Raccordo-comuni-2011-distretti-2011.zip", TOWN_LIST)
    towns["province"] = (towns["ISTAT_2011"] // 1000).replace(FORMER_CODES)
    people = "POP 2011"
    found = []
    for row in listed.itertuples():
        inside = towns[towns["SLL_2011"] == row.SLL_2011]
        main = int(inside.loc[inside["CAPOL_SLL_2011"] == 1, "province"].iloc[0])
        shares = inside.groupby("province")[people].sum() / inside[people].sum()
        others = [int(code) for code, share in shares.items() if share >= SHARE and code != main]
        found.append(
            {
                "code": f"{int(row.SLL_2011):04d}",
                "name": title(str(row.DEN_SLL_2011)),
                "kind": int(row.COD_SPEC),
                "provinces": [f"{code:03d}" for code in [main, *others]],
            }
        )
    return found


def read_excel(archive: str, name: str) -> pd.DataFrame:
    with zipfile.ZipFile(RAW / archive) as opened, opened.open(name) as file:
        return pd.read_excel(file, sheet_name=1)


def write_outlines(found: list[dict[str, object]]) -> None:
    """Simplify the outlines for the page. Shared borders stay shared (mapshaper)."""
    provinces = province_table()
    provinces["code"] = [f"{int(code):03d}" for code in provinces["COD_PROV"]]
    provinces["name"] = provinces["DEN_UTS"].replace(
        {"Forli'-Cesena": "Forlì-Cesena", "Massa Carrara": "Massa-Carrara"}
    )
    provinces["name_en"] = provinces["name"].replace(ENGLISH)
    areas = gpd.read_file(f"zip://{RAW / 'SLL2011_shapefile.zip'}")
    areas["code"] = [f"{int(code):04d}" for code in areas["SLL_2011"]]
    names = {str(district["code"]): str(district["name"]) for district in found}
    areas = areas[areas["code"].isin(list(names))].copy()
    areas["name"] = areas["name_en"] = areas["code"].map(names)
    if len(areas) != len(found):
        raise ValueError("A district has no outline")
    simplify(provinces, DATA / "provinces.topo.json", "8%")
    simplify(areas, DATA / "districts.topo.json", "6%")


def simplify(table: gpd.GeoDataFrame, out: Path, keep: str) -> None:
    source = RAW / f"{out.name.split('.')[0]}.geojson"
    table[["code", "name", "name_en", "geometry"]].sort_values("code").to_crs(4326).to_file(
        source, driver="GeoJSON"
    )
    steps = ["-simplify", keep, "keep-shapes", "-rename-layers", "units"]
    command = ["npx", "--yes", "mapshaper@0.8.18", str(source), *steps]
    subprocess.run([*command, "-o", str(out), "format=topojson", "quantization=20000"], check=True)
    if len(json.loads(out.read_text())["objects"]["units"]["geometries"]) != len(table):
        raise ValueError(f"{out.name} lost an outline")
