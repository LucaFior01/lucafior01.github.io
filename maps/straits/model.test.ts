import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { distance, Lanes, type LanesFile } from "./lanes";
import { Model, type Outcome, type TradeFile } from "./model";
import { PASSAGES, STORIES } from "./words";

const read = (name: string): unknown => JSON.parse(readFileSync(join(import.meta.dirname, "data", name), "utf8"));
const file = read("lanes.json") as LanesFile;
const trade = read("trade.json") as TradeFile;
const model = new Model(file, trade);

async function closing(...ids: string[]): Promise<Outcome> {
  const outcome = await model.run(new Set(ids));
  if (outcome === null) throw new Error("stopped");
  return outcome;
}

/** A square of four places, with a short way over 1 and a long way over 2 and 3. */
const SQUARE: LanesFile = {
  nodes: [0, 0, 1, 0, 0, 5, 2, 0],
  edges: [0, 1, 1, 3, 0, 2, 2, 3],
  passages: [{ id: "near", place: [1, 0], edges: [1] }, { id: "far", place: [0, 5], edges: [2] }],
};

describe("lanes", () => {
  const square = new Lanes(SQUARE);

  it("take the short way, the long way or none", () => {
    expect(square.path(0, 3, square.blocked(new Set()))).toEqual([[0, 0], [1, 0], [2, 0]]);
    expect(square.path(0, 3, square.blocked(new Set(["near"])))).toEqual([[0, 0], [0, 5], [2, 0]]);
    expect(square.path(0, 3, square.blocked(new Set(["near", "far"])))).toBeNull();
  });

  it("measure the length of the path they give", () => {
    const lanes = new Lanes(file);
    const open = lanes.blocked(new Set());
    const tree = lanes.from(0, open);
    for (const to of [50, 4000, lanes.size - 1]) {
      const path = lanes.path(0, to, open)!;
      const length = path.slice(1).reduce((sum, place, k) => sum + distance(path[k]!, place), 0);
      expect(length).toBeCloseTo(tree.km[to]!, 6);
    }
  });
});

describe("closing passages", () => {
  it("changes nothing when none is closed", async () => {
    const { effects, world } = await closing();
    for (const effect of [...effects.values(), world]) expect(effect).toMatchObject({ longer: 0, detoured: 0, cut: 0 });
  });

  it("never brings coasts closer, and closing more never helps", async () => {
    const [open, some, more] = [await closing(), await closing("suez", "malacca"), await closing("suez", "malacca", "sunda", "gibraltar")];
    for (let k = 0; k < open.km.length; k += 1) {
      expect(some.km[k]! >= open.km[k]!).toBe(true);
      expect(more.km[k]! >= some.km[k]!).toBe(true);
    }
    for (const [code, effect] of some.effects) expect(more.effects.get(code)!.cut).toBeGreaterThanOrEqual(effect.cut);
  });

  it("works both ways: from A to B is as far as from B to A", async () => {
    const { km } = await closing("panama", "bab-el-mandeb");
    const side = Math.sqrt(km.length);
    for (let a = 0; a < side; a += 7) {
      for (let b = 0; b < a; b += 1) {
        const [there, back] = [km[a * side + b]!, km[b * side + a]!];
        expect(there === back || Math.abs(there - back) < 1e-6).toBe(true);
      }
    }
  });

  it("keeps shares between 0 and 1 and the value of trade the same", async () => {
    const [open, shut] = [await closing(), await closing(...file.passages.map(({ id }) => id))];
    for (const [code, effect] of shut.effects) {
      expect(effect.value).toBeCloseTo(open.effects.get(code)!.value, 0);
      expect(effect.longer).toBeGreaterThanOrEqual(0);
      expect(effect.detoured + effect.cut).toBeLessThanOrEqual(1 + 1e-9);
    }
  });

  it("cuts off the ports behind a passage", async () => {
    const { effects } = await closing("hormuz");
    for (const code of ["KWT", "QAT", "BHR", "IRQ"]) expect(effects.get(code)!.cut).toBeGreaterThan(0.7);
    expect(effects.get("OMN")!.cut).toBeLessThan(0.3);
    expect(effects.get("CHL")!.cut).toBeLessThan(0.05);
  });

  it("leaves a way round every passage that has one", async () => {
    for (const id of ["suez", "bab-el-mandeb", "malacca", "sunda", "lombok", "panama", "gibraltar", "taiwan", "dover"]) {
      const { world } = await closing(id);
      expect(world.cut).toBe(0);
      expect(world.detoured).toBeGreaterThan(0);
    }
  });

  it("gives up an answer nobody waits for", async () => {
    expect(await new Model(file, trade).run(new Set(["suez"]), () => true)).toBeNull();
  });
});

describe("partners", () => {
  it("add up to the country's own effect", async () => {
    const outcome = await closing("suez");
    const partners = model.partners("ITA", outcome);
    const effect = outcome.effects.get("ITA")!;
    const sum = (of: (partner: (typeof partners)[number]) => number): number => partners.reduce((total, partner) => total + of(partner), 0);
    expect(sum(({ value }) => value) / effect.value).toBeCloseTo(1, 6);
    expect(sum(({ value, cut }) => value * cut) / effect.value).toBeCloseTo(effect.cut, 6);
  });

  it("are reached from a port of the country, or of its neighbour with ports", async () => {
    const { km } = await closing("suez");
    const nodes = (code: string): number[] => trade.coasts.filter(([country]) => trade.countries[country] === code).map(([, node]) => node);
    expect(nodes("ITA")).toContain(model.busiest("ITA", "CHN", km)![0]);
    expect(nodes(trade.gateways["CHE"]!)).toContain(model.busiest("CHE", "CHN", km)![0]);
    expect(model.busiest("ITA", "XXX", km)).toBeNull();
  });
});

describe("the data", () => {
  it("names every passage in the words", () => {
    expect(file.passages.map(({ id }) => id).sort()).toEqual(Object.keys(PASSAGES).sort());
    for (const { closed } of STORIES) for (const id of closed) expect(PASSAGES).toHaveProperty(id);
  });

  it("splits each country's trade over its coasts without losing any", () => {
    for (const k of trade.countries.keys()) {
      const own = trade.coasts.filter(([country]) => country === k);
      if (own.length === 0) expect(trade.countries).toContain(trade.gateways[trade.countries[k]!]);
      else for (const way of [2, 3] as const) expect(own.reduce((sum, coast) => sum + coast[way], 0)).toBeCloseTo(1, 1);
    }
  });
});
