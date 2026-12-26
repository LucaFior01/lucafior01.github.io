import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { apart, at, history, origins, ranked, sum, type Data } from "./data";
import { STORIES } from "./stories";
import { FAMILIES, KINDS } from "./words";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "data/exports.json"), "utf8")) as Data;
const codes = (file: string): string[] =>
  (JSON.parse(readFileSync(join(import.meta.dirname, "data", file), "utf8")) as { objects: { units: { geometries: { properties: { code: string } }[] } } }).objects.units.geometries.map(
    ({ properties }) => properties.code,
  );

const small: Data = {
  products: [
    ["A", "food", "Apples", "Mele", "", ""],
    ["B", "metals", "Bolts", "Bulloni", "", ""],
    ["C", "fashion", "Coats", "Cappotti", "", ""],
    ["V", "none", "Supplies", "Provviste", "", ""],
  ],
  provinces: ["001", "002"],
  countries: [],
  districts: [],
  years: [
    { year: 2000, italy: [100, 800, 1, 99], provinces: [[30, 60, 1, 9], []], buyers: [[], []] },
    { year: 2001, italy: [100, 800, 1, 99], provinces: [[30, 60, 0, 10], [70, 740, 1, 89]], buyers: [[], []] },
  ],
};

describe("on invented figures", () => {
  const [first] = small.years;
  if (first === undefined) throw new Error("no year");
  it("ranks products and leaves out what is not one", () => {
    expect(ranked(small, [30, 20, 0, 50]).map(({ product }) => product)).toEqual([0, 1]);
    expect(at(ranked(small, [30, 20, 0, 50]), 0).share).toBeCloseTo(0.3);
  });
  it("sets a province apart by what is unusual and large, not by a tiny oddity", () => {
    // Coats are ten times Italy's share, but only 1% of the province's exports.
    expect(apart(small, at(first.provinces, 0), first.italy)?.product).toBe(0);
  });
  it("finds nothing apart in a province just like Italy", () => {
    expect(apart(small, first.italy, first.italy)).toBeNull();
    expect(apart(small, first.italy.map((value) => value * 7), first.italy)).toBeNull();
  });
  it("does not depend on the unit of money", () => {
    const own = at(first.provinces, 0);
    expect(apart(small, own.map((v) => v / 1000), first.italy)?.product).toBe(apart(small, own, first.italy)?.product);
  });
  it("keeps a province without figures empty rather than zero", () => {
    expect(origins(first, 0)).toEqual([0.3, null]);
    expect(history(small, 1, 0)[0]).toBeNull();
  });
});

describe("the published figures", () => {
  it("have the same provinces and districts as the outlines", () => {
    expect(codes("provinces.topo.json")).toEqual(data.provinces);
    expect(data.provinces).toHaveLength(107);
    expect(codes("districts.topo.json").sort()).toEqual(data.districts.map(({ code }) => code).sort());
    expect(data.districts).toHaveLength(141);
  });
  it("cover every year, with provinces above Italy only where ISTAT moves hidden goods", () => {
    // From 2019 a province's hidden metals, weapons or aircraft are counted under these two, but not in Italy's figures.
    const receivers = ["CH259", "CK281"];
    expect(data.years.map(({ year }) => year)).toEqual(Array.from({ length: 31 }, (_, k) => 1995 + k));
    for (const { year, italy, provinces } of data.years) {
      italy.forEach((all, product) => {
        const moved = year >= 2019 && receivers.includes(at(data.products, product)[0]) ? 0.07 * all : 0;
        // Rounded to thousands of euros, 107 times.
        expect(sum(provinces.map((values) => values[product] ?? 0))).toBeLessThanOrEqual(all + moved + 107);
      });
      expect(sum(provinces.map(sum)) / sum(italy)).toBeGreaterThan(0.95);
    }
  });
  it("name every buyer in both languages", () => {
    for (const lang of ["en", "it"]) {
      const names = new Intl.DisplayNames([lang], { type: "region" });
      for (const code of data.countries) expect(names.of(code)).not.toBe(code);
      expect(data.countries).not.toContain("EU");
    }
  });
  it("lose a province only before it existed", () => {
    const from: Record<string, number> = { "108": 2010, "109": 2010, "110": 2010, "111": 2018 };
    for (const { year, provinces } of data.years) {
      provinces.forEach((values, index) => expect(values.length > 0).toBe(year >= (from[at(data.provinces, index)] ?? 0)));
    }
  });
  it("name a known family and industry everywhere", () => {
    for (const [, family] of data.products) expect(family === "none" || family in FAMILIES).toBe(true);
    for (const { kind, provinces } of data.districts) {
      expect(kind in KINDS).toBe(true);
      expect(provinces.every((code) => data.provinces.includes(code))).toBe(true);
    }
  });
  it("list buyers from the largest, never above the province's total", () => {
    for (const { provinces, buyers } of data.years) {
      buyers.forEach((row, index) => {
        const values = row.filter((_, k) => k % 2 === 1);
        expect([...values].sort((a, b) => b - a)).toEqual(values);
        expect(sum(values)).toBeLessThanOrEqual(sum(at(provinces, index)) + 107);
      });
    }
  });
});

it("stories point at places, years and products that exist", () => {
  for (const { province, year, mode } of STORIES) {
    expect(data.provinces).toContain(province);
    expect(data.years.some((entry) => entry.year === year)).toBe(true);
    expect(["biggest", "apart", ...data.products.map(([code]) => code)]).toContain(mode);
  }
});
