"""The two files the page loads, made from a small invented world."""

import csv
import gzip
import json
from pathlib import Path

import duckdb
import numpy as np
import pytest

from tradedistance.build import LOWEST, build, decode, encode
from tradedistance.sources import CODES, YEARS

COUNTRIES = ("AAA", "BBB", "CCC", "DDD", "EEE")


@pytest.fixture
def raw(tmp_path: Path) -> Path:
    rng = np.random.default_rng(5)
    database = duckdb.connect()
    database.execute("create table pairs (year int, o text, d text, total double, fuel double)")
    database.execute("create table distance (o text, d text, km bigint)")
    for i, o in enumerate(COUNTRIES):
        for j, d in enumerate(COUNTRIES):
            if o == d:
                continue
            database.execute("insert into distance values (?, ?, ?)", [o, d, 500 * (i + j)])
            for year in YEARS:
                total = 0.0 if o == "EEE" else float(rng.uniform(1e6, 2e7))
                fuel = total * float(rng.uniform(0, 0.5))
                database.execute(
                    "insert into pairs values (?, ?, ?, ?, ?)", [year, o, d, total, fuel]
                )
    database.execute("insert into pairs values (2023, 'AAA', 'TNY', 5000, 0)")
    database.execute("insert into distance values ('TNY', 'AAA', 900), ('AAA', 'TNY', 900)")
    for table in ("pairs", "distance"):
        database.execute(f"copy {table} to '{tmp_path / table}.parquet'")
    return tmp_path


def test_the_files_hold_the_trade_and_leave_out_small_countries(raw: Path, tmp_path: Path) -> None:
    build(raw, tmp_path / "data")
    model = json.loads((tmp_path / "data" / "model.json").read_text())
    assert model["countries"] == list(COUNTRIES)
    count, years = len(COUNTRIES), len(YEARS)
    assert len(model["km"]) == count * (count - 1) / 2
    split = np.frombuffer(gzip.decompress((tmp_path / "data" / "trade.bin").read_bytes()), np.uint8)
    codes = np.frombuffer(split.reshape(2, -1).T.tobytes(), "<u2").reshape(2, count, count, years)
    trade = decode(codes)
    total, fuel = duckdb.execute(
        f"select total, fuel from '{raw / 'pairs.parquet'}' where o='AAA' and d='CCC' and year=2010"
    ).fetchall()[0]
    assert trade[0, 0, 2, 2010 - YEARS[0]] == pytest.approx(total, rel=0.003)
    assert trade[1, 0, 2, 2010 - YEARS[0]] == pytest.approx(total - fuel, rel=0.003)
    for goods in ("all", "no_fuel"):
        assert len(model["goods"][goods]) == years
        for fitted in model["goods"][goods]:
            assert fitted["exporter"][4] is None  # exports nothing
            assert all(value is not None for value in fitted["importer"])


def test_a_value_survives_the_encoding() -> None:
    value = np.geomspace(LOWEST, 9e8, 5000)
    np.testing.assert_allclose(decode(encode(value)), value, rtol=0.0025)
    assert (decode(encode(np.array([0.0, LOWEST / 2]))) == 0).all()


def test_every_shape_in_the_table_of_codes_is_on_the_map() -> None:
    outlines = CODES.parents[4] / "website" / "boundaries" / "world.topo.json"
    world = json.loads(outlines.read_text())
    shapes = {unit["properties"]["code"] for unit in world["objects"]["units"]["geometries"]}
    with CODES.open(encoding="utf-8") as file:
        rows = list(csv.DictReader(file))
    assert {row["shape"] for row in rows} - {""} <= shapes
    assert len({row["baci_code"] for row in rows}) == len(rows)
    assert next(row for row in rows if row["baci_code"] == "490")["shape"] == "TWN"
