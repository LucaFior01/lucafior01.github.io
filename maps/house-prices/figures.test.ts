import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { GeometryCollection, Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { burden, LOCAL, median, ranks, readTowns, typed, type Town, type TownFile } from "./figures";

const town: Town = { id: "1", province: "AA", taxpayers: 10, income: 20_000, price: 1000, cheapest: 500, dearest: 1500, rent: 5 };
const read = (name: string): unknown => JSON.parse(readFileSync(join(import.meta.dirname, "data", name), "utf8"));

describe("burden", () => {
  it("counts years to buy and the share spent on rent", () => {
    expect(burden(town, "buy", LOCAL)).toBe(4);
    expect(burden(town, "rent", LOCAL)).toBeCloseTo(0.24);
    expect(burden({ ...town, rent: null }, "rent", LOCAL)).toBeNull();
  });
  it("doubles with the price or the size, and halves with twice the income", () => {
    const base = burden(town, "buy", LOCAL)!;
    expect(burden({ ...town, price: 2000 }, "buy", LOCAL)).toBe(2 * base);
    expect(burden(town, "buy", { ...LOCAL, size: 160 })).toBe(2 * base);
    expect(burden(town, "buy", { ...LOCAL, income: 40_000 })).toBe(base / 2);
  });
  it("ignores the town's income once the visitor gives one", () => {
    const mine = { income: 30_000, size: 60 };
    expect(burden({ ...town, income: 1 }, "buy", mine)).toBe(burden(town, "buy", mine));
  });
});

it("ranks from the least affordable, and equal towns share a place", () => {
  expect([...ranks(new Map([["a", 1], ["b", 3], ["c", 3], ["d", 2]]))].sort()).toEqual([["a", 4], ["b", 1], ["c", 1], ["d", 3]]);
});

it("finds the middle value", () => {
  expect(median([3, 1, 2])).toBe(2);
  expect(median([4, 1, 2, 3])).toBe(2.5);
});

it("accepts only sensible typed numbers", () => {
  expect(typed("25000", 1000, 1e6)).toBe(25_000);
  for (const wrong of ["", " ", "abc", "5", "-4000", "1e9"]) expect(typed(wrong, 1000, 1e6)).toBeNull();
});

describe("the published data", () => {
  const file = read("towns.json") as TownFile;
  const towns = [...readTowns(file).values()];
  const units = (read("towns.topo.json") as Topology).objects["units"] as GeometryCollection<{ code: string }>;
  const outlines = new Set(units.geometries.map(({ properties }) => (properties as { code: string }).code));

  it("has sensible figures for every town", () => {
    expect(towns.length).toBeGreaterThan(7700);
    for (const { id, price, cheapest, dearest, income, rent } of towns) {
      expect(id).toMatch(/^\d{6}$/);
      expect(price).toBeGreaterThanOrEqual(cheapest);
      expect(price).toBeLessThanOrEqual(dearest);
      expect(income).toBeGreaterThan(1000);
      expect(rent === null || rent > 0).toBe(true);
    }
  });
  it("has an outline for every town, once prices, incomes and outlines are of the same date", () => {
    expect(outlines.size).toBe(7896);
    const lost = towns.filter(({ id }) => !outlines.has(id));
    expect(lost.length).toBeLessThanOrEqual(file.incomes === 2024 ? 0 : 40);
  });
});
