import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { AREAS, EUROSTAT_BASE, baseOf, fillIn, joinedLater, rankOf, shownValue, stepsOf, valueOf, type Data, type Source } from "./data";
import { STORIES } from "./stories";

const read = (name: string): Source => JSON.parse(readFileSync(join(import.meta.dirname, "data", name), "utf8")) as Source;
const eurostat = read("eurostat.json");
const codes = Object.keys(eurostat.regions);

/** Invented figures in the shape of Felice's table, which may not be in the repository. */
const years = [1871, 1881, 1891, 1901, 1911, 1921, 1931, 1938, 1951, 1961, 1971, 1981, 1991, 2001, 2011];
const row = (seed: number): number[] => years.map((_, column) => 60 + ((seed * 7 + column * 5) % 80));
const invented: Source = {
  years,
  regions: Object.fromEntries(codes.map((code, k) => [code, row(k)])),
  areas: { NW: row(31), NEC: row(32), S: row(33) },
};
const data: Data = { history: invented, eurostat };

describe("the two sources", () => {
  it("shows Felice's years and then Eurostat's latest", () => {
    expect(stepsOf(data)).toEqual([...years, Math.max(...eurostat.years)]);
  });

  it("never counts a change from one source to the other", () => {
    const latest = Math.max(...eurostat.years);
    for (const asked of years) {
      expect(baseOf(data, latest, asked)).toBe(EUROSTAT_BASE);
      expect(shownValue(data, "12", latest, "change", asked)).toBe(valueOf(eurostat, "12", latest) - valueOf(eurostat, "12", EUROSTAT_BASE));
    }
  });

  it("has no change in the starting year", () => {
    for (const year of years) for (const code of codes) expect(shownValue(data, code, year, "change", year)).toBe(0);
  });
});

describe("the figures", () => {
  it("ranks from 1, with ties sharing a rank", () => {
    const source: Source = { years: [2000], regions: { a: [90], b: [120], c: [90], d: [70] }, areas: { NW: [], NEC: [], S: [] } };
    expect(["a", "b", "c", "d"].map((place) => rankOf(source, place, 2000))).toEqual([2, 1, 2, 4]);
  });

  it("refuses a year it does not have", () => {
    expect(() => valueOf(invented, "01", 1941)).toThrow();
  });

  it("hatches only the regions that joined later, and only before 1921", () => {
    expect(codes.filter((code) => joinedLater(code, 1911))).toEqual(["04", "06"]);
    expect(codes.filter((code) => joinedLater(code, 1921))).toEqual([]);
  });
});

describe("the stories", () => {
  it("fills in every figure, in both languages", () => {
    for (const { text } of STORIES) for (const words of [text.en, text.it]) expect(fillIn(words, invented)).not.toMatch(/[{}]/);
  });

  // The claims in words can only be checked against the real table.
  const real = existsSync(join(import.meta.dirname, "data", "history.json")) ? read("history.json") : null;
  it.skipIf(real === null)("says what the table says", () => {
    const at = (place: string, year: number): number => valueOf(real as Source, place, year);
    const south = codes.filter((code) => Number(code) >= 13);
    const rest = codes.filter((code) => Number(code) < 13);
    expect(at("15", 1871)).toBeGreaterThan(100);
    expect(at("15", 1871)).toBeGreaterThan(at("05", 1871));
    expect(at("11", 1871)).toBeLessThan(at("19", 1871));
    expect(Math.max(...south.map((code) => at(code, 1951)))).toBeLessThan(Math.min(...rest.map((code) => at(code, 1951))));
    for (const code of south) expect(at(code, 1971)).toBeGreaterThan(at(code, 1951));
    expect(at("S", 2011)).toBeLessThan(at("S", 1971));
    // "Most of the gap opened between 1911 and 1951."
    const gap = (year: number): number => at("NW", year) - at("S", year);
    expect(gap(1951) - gap(1911)).toBeGreaterThan((gap(1951) - gap(1871)) / 2);
  });

  it.skipIf(real === null)("has whole rows, and areas between their poorest and richest region", () => {
    const table = real as Source;
    expect(Object.keys(table.regions).sort()).toEqual([...codes].sort());
    const inside = { NW: ["01", "02", "03", "07"], NEC: ["04", "05", "06", "08", "09", "10", "11", "12"], S: codes.filter((code) => Number(code) >= 13) };
    for (const year of table.years) {
      for (const area of AREAS) {
        const values = inside[area].map((code) => valueOf(table, code, year));
        expect(valueOf(table, area, year)).toBeGreaterThanOrEqual(Math.min(...values));
        expect(valueOf(table, area, year)).toBeLessThanOrEqual(Math.max(...values));
      }
    }
  });
});
