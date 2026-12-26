"""Gives every town its station: its own main one, or the nearest within ten kilometres."""

from dataclasses import dataclass

import geopandas as gpd
import numpy as np
import pandas as pd
from scipy.spatial import cKDTree

from traintime import emilia, missing, sources
from traintime.stations import Ints, on_plane

NEAR = 10.0
"""Kilometres in a straight line from the middle of a town to a station."""
ON_THE_EDGE = 500
"""Metres. A station this close to a town's outline, on a pier or a bridge, is in that town."""
MAIN = {
    "027042": "VENEZIA S.LUCIA",  # not Mestre
    "035033": "REGGIO EMILIA",  # not the high-speed station, outside the city
    "085004": "CALTANISSETTA CENTRALE",  # not Xirbi, a junction
}
"""Cities whose own station is not the one with most long-distance trains."""


@dataclass(frozen=True)
class Towns:
    codes: list[str]
    names: list[str]
    province: Ints
    station: Ints
    """The station each town uses, or -1."""
    kilometres: "np.ndarray[tuple[int], np.dtype[np.float64]]"
    """How far it is, and 0 where it is the town's own."""
    without_data: Ints
    """The line without a timetable file that serves the town, or -1."""


def outlines() -> gpd.GeoDataFrame:
    if not sources.BOUNDARIES.exists():
        raise SystemExit(f"Download {sources.BOUNDARIES.name} by hand into raw/. The README says from where.")
    layer = "Limiti01012022_g/Com01012022_g/Com01012022_g_WGS84.shp"
    towns = gpd.read_file(f"zip://{sources.BOUNDARIES}!{layer}")
    return towns.sort_values("PRO_COM_T").reset_index(drop=True)


def residents(codes: list[str]) -> list[int]:
    """People living in each town on 31 December 2021, the eve of the outlines' own date."""
    table = pd.read_csv(sources.POPULATION.path, usecols=["REF_AREA", "TIME_PERIOD", "OBS_VALUE"], dtype=str)
    year = table[table.TIME_PERIOD == "2021"].set_index("REF_AREA").OBS_VALUE.astype(int)
    people = year.reindex(codes)
    if people.isna().any() or people.sum() != year["IT"]:
        raise ValueError("The towns of the population table are not those of the outlines")
    return [int(value) for value in people]


def provinces() -> dict[int, str]:
    """The name of each province or metropolitan city, by its number."""
    layer = "Limiti01012022_g/ProvCM01012022_g/ProvCM01012022_g_WGS84.shp"
    table = gpd.read_file(f"zip://{sources.BOUNDARIES}!{layer}")
    return dict(zip(table.COD_PROV.tolist(), table.DEN_UTS.tolist(), strict=True))


def town_of(towns: gpd.GeoDataFrame, places: pd.DataFrame) -> pd.DataFrame:
    """The town each place lies in, or -1 abroad, and how far outside its outline in metres."""
    points = gpd.GeoDataFrame(
        geometry=gpd.points_from_xy(places.lon, places.lat), index=places.index, crs="EPSG:4326"
    ).to_crs(towns.crs)
    joined = gpd.sjoin_nearest(
        points, towns[["geometry"]], how="left", max_distance=ON_THE_EDGE, distance_col="outside"
    )
    first = joined[~joined.index.duplicated()]
    return pd.DataFrame(
        {"town": first.index_right.fillna(-1).astype(int), "outside": first.outside.fillna(0)}
    )


def main_stations(table: pd.DataFrame, codes: list[str]) -> dict[int, int]:
    """Each town's busiest station, by long-distance trains, then by all trains.

    One inside the town comes before one at its edge: Chiasso is not Como's.
    """
    ranked = table[table.town >= 0].sort_values(["outside", "fast", "calls"], ascending=[True, False, False])
    first = ranked[~ranked.town.duplicated()]
    found = dict(zip(first.town.tolist(), first.index.tolist(), strict=True))
    for code, name in MAIN.items():
        found[codes.index(code)] = table.index[table["name"] == name][0]
    return found


def assign(table: pd.DataFrame) -> Towns:
    towns = outlines()
    codes = towns.PRO_COM_T.tolist()
    own = main_stations(table.join(town_of(towns, table)), codes)
    middle = towns.representative_point().to_crs("EPSG:4326")
    # Stations just over the border are left out: this is a map of Italy.
    italian = np.array(sorted(set(own.values())))
    places = on_plane(table.lat.to_numpy()[italian], table.lon.to_numpy()[italian])
    away, nearest = cKDTree(places).query(on_plane(middle.y.to_numpy(), middle.x.to_numpy()))
    station = np.where(away <= NEAR, italian[nearest], -1)
    kilometres = np.where(away <= NEAR, away, 0.0)
    for town, stop in own.items():
        station[town], kilometres[town] = stop, 0.0

    listed = emilia.trainline(sources.TRAINLINE.path)
    known = emilia.gazetteer(listed) | {place[0]: place for place in listed}
    without = np.full(len(codes), -1)
    for line, stops in enumerate(missing.LINES.values()):
        found = [known[name] if name in known else known[emilia.key(name)] for name in stops]
        for town in town_of(towns, pd.DataFrame(found, columns=["name", "lat", "lon"])).town:
            if town >= 0 and town not in own:
                without[town] = line
                station[town], kilometres[town] = -1, 0.0
    return Towns(
        codes, towns.COMUNE.tolist(), towns.COD_PROV.to_numpy(np.int64), station, kilometres, without
    )
