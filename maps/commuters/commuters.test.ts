import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { shapesOf } from "../../shared/shapes";
import { about } from "./about";
import { areaOf, at, destinations, hasMoved, type Data } from "./data";
import { STORIES } from "./stories";

const file = <T>(name: string): T => JSON.parse(readFileSync(join(import.meta.dirname, "data", name), "utf8")) as T;
const data = file<Data>("towns.json");
const towns = shapesOf(file<Topology>("towns.topo.json"));
const sum = (list: readonly number[]): number => list.reduce((total, value) => total + value, 0);
const position = new Map(towns.map(({ id }, index) => [id, index]));

describe("the published data", () => {
  it("adds up to ISTAT's total", () => {
    expect(towns).toHaveLength(7904);
    expect(sum(data.commuters)).toBe(19_565_808);
    expect(sum(data.jobs)).toBe(19_565_808);
  });

  it("puts every town in exactly one area, at every step", () => {
    for (const step of data.steps) {
      expect(step.area).toHaveLength(towns.length);
      expect(new Set(step.area).size).toBe(step.main.length);
      for (const list of [step.colour, step.province, step.areaInside]) expect(list).toHaveLength(step.main.length);
      step.main.forEach((town, area) => expect(at(step.area, town)).toBe(area));
    }
  });

  it("agrees with itself on who works inside", () => {
    for (const step of data.steps) {
      const people = step.main.map(() => 0);
      step.area.forEach((area, town) => (people[area] = at(people, area) + at(data.commuters, town)));
      const inside = sum(people.map((count, area) => count * at(step.areaInside, area))) / sum(people);
      expect(inside).toBeCloseTo(step.inside, 3);
    }
  });

  it("keeps fewer people inside as the areas get smaller", () => {
    const inside = data.steps.map((step) => step.inside);
    expect(inside).toEqual([...inside].sort((a, b) => b - a));
  });

  it("counts the towns that moved as the page does", () => {
    for (const step of data.steps) {
      const moved = towns.filter(({ id }, town) => hasMoved(data, step, id, town)).length;
      expect(moved / towns.length).toBeCloseTo(at(step.moved, 0), 3);
    }
  });
});

describe("a town's card", () => {
  it("never names more commuters than there are", () => {
    towns.forEach((_, town) => {
      const places = destinations(data, town);
      expect(sum(places.map(({ share }) => share))).toBeLessThanOrEqual(1.000001);
      expect(places.some((place) => place.town === town)).toBe(true);
    });
  });

  it("describes the area the town is in", () => {
    const step = at(data.steps, 0);
    const facts = areaOf(data, step, 0);
    expect(facts.area).toBe(at(step.area, 0));
    expect(facts.towns).toBe(step.area.filter((area) => area === facts.area).length);
  });
});

describe("words", () => {
  it("has a town that exists behind every story", () => {
    for (const { town } of STORIES) expect(position.has(town)).toBe(true);
  });

  it("fills in every figure of the About text", () => {
    for (const lang of ["en", "it"] as const) expect(about(lang, data)).not.toMatch(/undefined|NaN/);
  });
});
