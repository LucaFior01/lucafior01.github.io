import { readFileSync } from "node:fs";
import { join } from "node:path";
import type { Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { shapesOf } from "../website/shared/shapes";
import { about } from "./about";
import { areaOf, arrivals, at, centresIn, destinations, hasMoved, type Data } from "./data";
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

  it("only joins areas as the threshold falls", () => {
    data.steps.slice(1).forEach((step, k) => {
      const before = at(data.steps, k);
      expect(step.threshold).toBeLessThan(before.threshold);
      expect(step.inside).toBeGreaterThan(before.inside);
      const into = new Map<number, number>();
      before.area.forEach((area, town) => {
        const now = at(step.area, town);
        expect(into.get(area) ?? now).toBe(now);
        into.set(area, now);
      });
    });
  });

  it("puts towns with the centre that draws them", () => {
    const town = (code: string): number => position.get(code) ?? -1;
    const [milan, pavia, vercelli, alessandria] = ["015146", "018110", "002158", "006003"].map(town) as [number, number, number, number];
    for (const step of data.steps) {
      const main = (place: number): number => at(step.main, at(step.area, place));
      expect(main(pavia)).toBe(step.threshold <= 0.25 ? milan : pavia);
      expect([main(vercelli), main(alessandria)]).toEqual([vercelli, alessandria]);
    }
  });

  it("leaves most of a large city's commuters in its area", () => {
    for (const code of ["015146", "058091", "001272", "063049", "037006", "048017", "082053", "072006"]) {
      const city = position.get(code) ?? -1;
      for (const { area } of data.steps) {
        let [near, all] = [0, 0];
        data.to.forEach((to, town) => {
          for (let k = 0; k < to.length; k += 2) {
            if (to[k] !== city) continue;
            all += at(to, k + 1);
            if (at(area, town) === at(area, city)) near += at(to, k + 1);
          }
        });
        expect(near / all).toBeGreaterThan(0.5);
      }
    }
  });

  it("calls a town a near-tie only when it is one", () => {
    for (const step of data.steps) {
      for (const [town, other, own, rival] of step.ties) {
        expect(at(step.area, town)).not.toBe(other);
        expect(at(step.main, at(step.area, town))).not.toBe(town);
        expect(rival).toBeGreaterThanOrEqual(0.8 * own);
        expect(own + rival).toBeLessThanOrEqual(at(data.commuters, town) - at(data.stay, town));
      }
    }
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

describe("a smaller centre", () => {
  const pavia = position.get("018110") ?? -1;

  it("is named inside the larger area", () => {
    const step = at(data.steps.filter(({ threshold }) => threshold === 0.25), 0);
    expect(centresIn(data, step, at(step.area, pavia))).toContain(pavia);
  });

  it("shows who comes to work in it", () => {
    const { people, from } = arrivals(data, pavia);
    expect(people).toBe(at(data.jobs, pavia) - at(data.stay, pavia));
    expect(from).toHaveLength(5);
    expect(sum(from.map(({ share }) => share))).toBeLessThan(1);
  });
});

describe("words", () => {
  it("has a town that exists behind every story", () => {
    for (const { town, threshold } of STORIES) {
      expect(position.has(town)).toBe(true);
      if (threshold !== undefined) expect(data.steps.map((step) => step.threshold)).toContain(threshold);
    }
  });

  it("fills in every figure of the About text", () => {
    for (const lang of ["en", "it"] as const) expect(about(lang, data)).not.toMatch(/undefined|NaN/);
  });
});
