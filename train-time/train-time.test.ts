import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { geoArea, geoDistance } from "d3-geo";
import type { Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import type { Point } from "../website/shared/projection";
import { shapesOf } from "../website/shared/shapes";
import { about } from "./about";
import { at, duration, journeysFrom, kilometres, unpack, type Data, type Journey } from "./data";
import { beside, type Area } from "./labels";
import { STORIES } from "./stories";
import { apart, boxAround, circle, KM_PER_HOUR, ringHours, spot, stretched } from "./stretch";
import { TEXT, say } from "./words";

const file = (...path: string[]): Buffer => readFileSync(join(import.meta.dirname, ...path));
const data = JSON.parse(file("data", "stations.json").toString("utf8")) as Data;
const towns = shapesOf(JSON.parse(file("..", "commuters", "data", "towns.topo.json").toString("utf8")) as Topology);
const position = new Map(towns.map(({ id }, index) => [id, index]));
const stationOf = (town: string): number => at(data.station, position.get(town) ?? -1);
function from(town: string): (Journey | null)[] {
  const start = stationOf(town);
  const bytes = file("data", "from", `${at(data.stations, start)[4]}.bin`);
  return journeysFrom(data, start, bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength) as ArrayBuffer);
}

describe("the published data", () => {
  it("numbers the towns as the outlines borrowed from the commuters map do", () => {
    expect(towns).toHaveLength(data.station.length);
    // A station's town is the one that uses it, and the town's code starts with the province's.
    data.stations.forEach(([, , , town, province], station) => {
      expect(at(data.station, town)).toBe(station);
      expect(Number(at(towns, town).id.slice(0, 3))).toBe(province);
      expect(data.provinces[String(province)]).toBeTruthy();
    });
    for (const [town, line] of Object.entries(data.withoutData)) {
      expect(stationOf(town)).toBe(-1);
      expect(data.lines[line]).toBeDefined();
    }
  });

  it("has a file for every province with a station, of the right size", () => {
    const rows = new Map<number, number>();
    for (const [, , , , province] of data.stations) rows.set(province, (rows.get(province) ?? 0) + 1);
    for (const [province, count] of rows) {
      expect(existsSync(join(import.meta.dirname, "data", "from", `${province}.bin`))).toBe(true);
      expect(file("data", "from", `${province}.bin`)).toHaveLength(count * data.stations.length * 2);
    }
  });

  it("knows how many people live in every town", () => {
    expect(data.residents).toHaveLength(towns.length);
    expect(Math.min(...data.residents)).toBeGreaterThan(0);
    expect(data.residents.indexOf(Math.max(...data.residents))).toBe(position.get("058091"));
  });

  it("starts each row at its own station", () => {
    for (const town of ["058091", "015146", "082053", "092009"]) expect(from(town)[stationOf(town)]).toEqual({ minutes: 0, changes: 0, bus: false });
  });
});

describe("a journey", () => {
  it("is unpacked as it was packed", () => {
    expect(unpack(0xffff)).toBeNull();
    expect(unpack(215 | (2 << 11) | (1 << 15))).toEqual({ minutes: 215, changes: 2, bus: true });
  });

  it("is written in hours and minutes", () => {
    expect([45, 60, 215].map(duration)).toEqual(["45 min", "1 h", "3 h 35 min"]);
  });
});

describe("stretching by time", () => {
  const rome: Point = [12.5, 41.9];
  const milan: Point = [9.2, 45.5];

  it("sets the distance to the hours and keeps the direction", () => {
    const moved = stretched(rome, milan, 180);
    expect(geoDistance(rome, moved) * 6371).toBeCloseTo(3 * KM_PER_HOUR, 3);
    // Still on the way from Rome to Milan.
    expect(geoDistance(rome, moved) + geoDistance(moved, milan)).toBeCloseTo(geoDistance(rome, milan), 6);
    expect(stretched(rome, rome, 0)).toEqual(rome);
  });

  it("draws spots that are filled inside, not outside", () => {
    expect(geoArea(spot(milan, 8))).toBeLessThan(0.001);
  });

  it("draws few rings, and keeps every place in view", () => {
    for (const hours of [0.5, 3, 7, 11, 24]) {
      const rings = ringHours(hours);
      expect(rings.length).toBeLessThanOrEqual(6);
      expect(rings.at(-1)).toBeGreaterThanOrEqual(hours);
    }
    expect(boxAround([rome, milan], 0)).toEqual([[9.2, 41.9], [12.5, 45.5]]);
  });
});

describe("circles", () => {
  it("have an area that stands for the residents, down to a smallest size", () => {
    const of = (residents: number, closer = 1): number => circle(residents, 2_800_000, 800, closer);
    expect((of(1_200_000) / of(300_000)) ** 2).toBeCloseTo(4, 6);
    expect(of(100)).toBe(of(1000));
    // Zooming in must pull them apart, so they grow less than the map.
    expect(of(300_000, 4)).toBeGreaterThan(of(300_000));
    expect(of(300_000, 4)).toBeLessThan(2 * of(300_000));
  });

  it("never touch, keep the first ones, and all appear once there is room", () => {
    // A made-up crowd: numbers that jump about, but are the same on every run.
    const crowd = Array.from({ length: 300 }, (_, k) => ({ x: (k * 7919) % 400, y: (k * 104_729) % 390, radius: 20 / (1 + k / 10) }));
    const drawn = crowd.filter((_, k) => apart(crowd, 8)[k]);
    expect(drawn[0]).toBe(crowd[0]);
    expect(drawn.length).toBeLessThan(crowd.length);
    drawn.forEach((a, k) => {
      for (const b of drawn.slice(k + 1)) expect(Math.hypot(a.x - b.x, a.y - b.y)).toBeGreaterThanOrEqual(Math.max(8, a.radius + b.radius));
    });
    expect(apart(crowd.map(({ x, y, radius }) => ({ x: x * 100, y: y * 100, radius })), 8)).not.toContain(false);
  });
});

describe("a name beside a place", () => {
  const frame = { width: 200, height: 100 };

  it("goes right, or left at the edge, and never over another", () => {
    expect(beside([50, 50], 5, 60, [], frame)).toEqual([55, 50]);
    expect(beside([180, 50], 5, 60, [], frame)).toEqual([115, 50]);
    const right: Area = [55, 46, 115, 54];
    expect(beside([50, 50], 5, 60, [right], frame)).toEqual([20, 37]);
    expect(beside([50, 50], 5, 60, [[0, 0, 200, 100]], frame)).toBeNull();
  });
});

describe("words", () => {
  it("gives in the stories the times and distances of the data", () => {
    for (const { facts, text, start, town } of STORIES) {
      for (const [a, b, minutes] of facts) {
        expect(from(a)[stationOf(b)]?.minutes, `${a} to ${b}`).toBe(minutes);
        for (const lang of ["en", "it"] as const) expect(text[lang]).toContain(duration(minutes));
      }
      expect(from(start)[stationOf(town)]).not.toBeNull();
      for (const lang of ["en", "it"] as const) {
        const told = [...text[lang].matchAll(/(\d+) km/g)].map((match) => Number(match[1]));
        const real = facts.map(([a, b]) => Math.round(kilometres(at(data.stations, stationOf(a)), at(data.stations, stationOf(b)))));
        for (const distance of told) expect(real).toContain(distance);
      }
    }
  });

  it("fills in every blank", () => {
    for (const lang of ["en", "it"] as const) {
      expect(about(lang, data)).not.toMatch(/undefined|NaN|\{/);
      for (const key of Object.keys(TEXT) as (keyof typeof TEXT)[]) {
        const blanks = [...TEXT[key].en.matchAll(/\{(\w+)\}/g)].map((match) => match[1] ?? "");
        expect(say(lang, key, Object.fromEntries(blanks.map((blank) => [blank, "x"])))).not.toContain("{");
      }
    }
  });
});
