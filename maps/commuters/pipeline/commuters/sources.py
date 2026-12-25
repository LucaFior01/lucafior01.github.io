"""Reads ISTAT's files from maps/commuters/raw/."""

import json
import subprocess
import urllib.request
import zipfile
from dataclasses import dataclass
from pathlib import Path

import geopandas as gpd
import numpy as np
import pandas as pd

from commuters.areas import Flows, Ints

HERE = Path(__file__).resolve().parents[2]
RAW = HERE / "raw"
DATA = HERE / "data"

MATRIX = "matrix_pendoLAVORO_2021"
MATRIX_URL = f"https://esploradati.istat.it/databrowser/DWL/PERMPOP/MATPEN/{MATRIX}.zip"
# ISTAT's main site often refuses scripts, so these two are downloaded by hand into raw/.
OUTLINES_URL = (
    "https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2022/Limiti01012022_g.zip"
)
ISTAT_AREAS_URL = "https://www.istat.it/wp-content/uploads/2025/09/SLL_2021.zip"


@dataclass(frozen=True)
class Towns:
    codes: list[str]  # ISTAT, six digits. The first three are the province.
    names: list[str]
    provinces: dict[str, str]
    istat_area: Ints  # position in istat_names
    istat_names: list[str]


def by_hand(url: str) -> Path:
    path = RAW / url.rsplit("/", 1)[1]
    if not path.exists():
        raise SystemExit(f"Download {url} into {RAW}")
    return path


def layer(name: str) -> gpd.GeoDataFrame:
    path = by_hand(OUTLINES_URL)
    return gpd.read_file(f"zip://{path}!Limiti01012022_g/{name}01012022_g/{name}01012022_g_WGS84.shp")


def read_towns() -> Towns:
    towns = layer("Com").sort_values("PRO_COM_T").reset_index(drop=True)
    provinces = layer("ProvCM")
    areas = gpd.read_file(f"zip://{by_hand(ISTAT_AREAS_URL)}").to_crs(towns.crs).sort_values("COD_SLL")
    areas = areas.reset_index(drop=True)
    # ISTAT gives only the areas' outlines, so each town goes to the area around a point inside it.
    points = gpd.GeoDataFrame(geometry=towns.representative_point())
    inside = gpd.sjoin(points, areas[["geometry"]], how="left", predicate="within")["index_right"]
    if len(inside) != len(towns) or inside.isna().any():
        raise ValueError("A town is not in exactly one ISTAT area")
    return Towns(
        codes=list(towns["PRO_COM_T"]),
        names=list(towns["COMUNE"]),
        provinces={
            f"{int(c):03d}": str(n) for c, n in zip(provinces["COD_PROV"], provinces["DEN_UTS"], strict=True)
        },
        istat_area=inside.to_numpy(dtype=np.int64),
        istat_names=[str(name).title() for name in areas["SLL_2021"]],
    )


def read_flows(codes: list[str]) -> Flows:
    path = RAW / f"{MATRIX}.zip"
    if not path.exists():
        urllib.request.urlretrieve(MATRIX_URL, path)
    with zipfile.ZipFile(path) as archive, archive.open(f"{MATRIX}.txt") as file:
        table = pd.read_csv(file, sep="\t", dtype={"Procom_res": str, "Procom_lav": str})
    return flows_from(table, codes)


def flows_from(table: pd.DataFrame, codes: list[str]) -> Flows:
    number = pd.Series(range(len(codes)), index=codes)
    home, work = table["Procom_res"].map(number), table["Procom_lav"].map(number)
    if home.isna().any() or work.isna().any():
        raise ValueError("The matrix has a town that the outlines lack")
    if set(table["Procom_res"]) != set(codes):
        raise ValueError("The outlines have a town that the matrix lacks")
    return Flows(
        len(codes),
        home.to_numpy().astype(np.int64),
        work.to_numpy().astype(np.int64),
        table["Pendolari"].to_numpy(dtype=np.float64),
    )


def write_outlines(names: dict[str, str], keep: str = "20%") -> Path:
    """Simplify the towns' outlines for the page. Shared borders stay shared (mapshaper)."""
    folder = RAW / "outlines"
    with zipfile.ZipFile(by_hand(OUTLINES_URL)) as archive:
        archive.extractall(folder)
    source = folder / "Limiti01012022_g/Com01012022_g/Com01012022_g_WGS84.shp"
    out = DATA / "towns.topo.json"
    steps = [
        *["-simplify", keep, "keep-shapes", "-proj", "wgs84", "-sort", "PRO_COM_T"],
        *["-each", "code=PRO_COM_T, name=COMUNE", "-filter-fields", "code,name", "-rename-layers", "units"],
        *["-o", str(out), "format=topojson", "quantization=30000"],
    ]
    subprocess.run(["npx", "--yes", "mapshaper@0.8.18", str(source), *steps], check=True)
    topology = json.loads(out.read_text())
    if [g["properties"]["code"] for g in topology["objects"]["units"]["geometries"]] != list(names):
        raise ValueError("The outlines are not in the towns' order")
    return out


def shared_borders(topology: dict[str, object]) -> list[tuple[int, int]]:
    """Pairs of towns that share a stretch of border, by position in the file."""

    def arcs(part: object) -> list[int]:
        return [part if part >= 0 else ~part] if isinstance(part, int) else [a for p in part for a in arcs(p)]  # type: ignore[attr-defined]

    geometries = topology["objects"]["units"]["geometries"]  # type: ignore[index]
    owners: dict[int, set[int]] = {}
    for town, geometry in enumerate(geometries):
        for arc in arcs(geometry.get("arcs", [])):
            owners.setdefault(arc, set()).add(town)
    return sorted({(min(o), max(o)) for o in owners.values() if len(o) == 2})
