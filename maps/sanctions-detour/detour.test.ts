import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { about } from "./about";
import { chart, linePath } from "./chart";
import { CHINA, Detour, LIMITS, RUSSIA, monthly, yearOf, type Arrivals, type Data, type Monthly } from "./detour";
import { STORIES, arrived, type Facts } from "./stories";
import { GOODS, GROUPS, UI, money, monthName } from "./words";

const read = <T>(name: string): T => JSON.parse(readFileSync(join(import.meta.dirname, "data", name), "utf8")) as T;
const data = read<Data>("trade.json");
const byMonth = read<Monthly>("monthly.json");
const arrivals = read<Arrivals>("arrivals.json");
const all = new Detour(data);
const facts: Facts = { detour: (group) => new Detour(data, group === null ? null : data.groups.indexOf(group)), monthly: byMonth, arrivals };
const AFTER = [2022, 2023, 2024];

/** Two goods, two calm years and one after. HUB passes goods on, HOME sells its own, QUIET doesn't report. */
const SMALL: Data = {
  source: "invented",
  years: [2020, 2021, 2023],
  provisional: 2024,
  sanctioning: ["ITA"],
  codes: [["a", 0], ["b", 1]],
  groups: ["x", "y"],
  sellers: ["EUU"],
  unseen: { "2020": [], "2021": [], "2023": ["QUIET"] },
  bought: { HUB: [[0, 1000, 1000, 20000], [1, 5000, 5000, 5000]], HOME: [[0, 1000, 1000, 1000]], QUIET: [[0, 1000, 1000, 90000]] },
  sold: { HUB: [[0, 0, 0, 12000], [1, 0, 0, 3000]], HOME: [[0, 1000, 1000, 40000]], QUIET: [[0, 500, 500, 0]], ITA: [[0, 9000, 11000, 100]] },
  from: { HUB: [[0, 1000, 1000, 20000], [1, 5000, 5000, 5000]] },
  other: { HUB: [100, 300, 400] },
};
const small = new Detour(SMALL, null, [2020, 2021]);

describe("detour", () => {
  it("takes the smaller rise, one good at a time", () => {
    // Good a: bought 19000 more, sold 12000 more. Good b: sold more without buying more.
    expect(small.possible("HUB", 2023)).toBe(12000);
    expect(small.possible("HOME", 2023)).toBe(0);
    expect(small.ceiling(2023)).toBe(12000);
  });

  it("never says more could have passed than either flow rose", () => {
    for (const group of [null, ...data.groups.keys()]) {
      const now = new Detour(data, group);
      for (const year of AFTER) {
        for (const place of now.others()) {
          const possible = now.possible(place, year);
          if (possible === null) continue;
          expect(possible).toBeGreaterThanOrEqual(0);
          expect(possible).toBeLessThanOrEqual((now.sold(place, year) ?? 0) + 1e-6);
          expect(possible).toBeLessThanOrEqual(now.bought(place, year) + 1e-6);
        }
      }
    }
  });

  it("a missing report is not a zero", () => {
    expect(small.sold("QUIET", 2023)).toBeNull();
    expect(small.possible("QUIET", 2023)).toBeNull();
    expect(small.signal("QUIET", 2023)).toBe("unseen");
    for (const [year, places] of Object.entries(data.unseen)) {
      for (const place of places) {
        expect(all.sold(place, Number(year))).toBeNull();
        // Nothing may be recorded where we say nobody reported.
        for (const [, ...values] of data.sold[place] ?? []) expect(values[data.years.indexOf(Number(year))]).toBe(0);
      }
    }
  });

  it("sorts countries by what their trade did", () => {
    expect(small.signal("HUB", 2023)).toBe("both");
    expect(small.signal("HUB", 2023, { ...LIMITS, share: 0.9 })).toBe("large");
    expect(small.signal("HOME", 2023)).toBe("sales");
    expect(small.signal("HOME", 2021)).toBe("none");
    expect(small.signal("ITA", 2023)).toBe("sanctioning");
    expect(small.signal(RUSSIA, 2023)).toBe("russia");
  });

  it("a different currency changes no colour", () => {
    const times = (rows: Record<string, number[][]>) => Object.fromEntries(Object.entries(rows).map(([place, lines]) => [place, lines.map(([key = 0, ...values]) => [key, ...values.map((value) => value * 7)])]));
    const dear = new Detour({ ...data, bought: times(data.bought), sold: times(data.sold) });
    for (const place of all.others()) expect(dear.signal(place, 2023, { ...LIMITS, least: LIMITS.least * 7 })).toBe(all.signal(place, 2023));
    expect(dear.ceiling(2023)).toBeCloseTo(7 * all.ceiling(2023), 3);
  });

  it("the groups add up to everything", () => {
    const groups = data.groups.map((_, index) => new Detour(data, index));
    const sum = (value: (detour: Detour) => number): number => groups.map(value).reduce((a, b) => a + b, 0);
    expect(sum((detour) => detour.ceiling(2023))).toBeCloseTo(all.ceiling(2023), 3);
    expect(sum((detour) => detour.direct(2023))).toBeCloseTo(all.direct(2023), 3);
    // Sellers are rounded one by one, so allow a few thousand dollars.
    const kaz = all.sellers("KAZ", 2023).reduce((total, { value }) => total + value, 0);
    expect(Math.abs(kaz - all.bought("KAZ", 2023))).toBeLessThan(100);
  });
});

describe("what the page claims", () => {
  it("the three countries stay in the strongest group with other limits", () => {
    const changes = [{ sold: 1.5 }, { sold: 3 }, { least: 2000 }, { least: 10000 }, { bought: 1.1 }, { bought: 1.5 }, { share: 0.05 }, { share: 0.2 }];
    for (const change of [{}, ...changes]) {
      for (const place of ["KAZ", "KGZ", "ARM"]) expect(all.signal(place, 2023, { ...LIMITS, ...change })).toBe("both");
    }
  });

  it("the calm years give a much smaller ceiling, about $0.3 billion", () => {
    const calm = [new Detour(data, null, [2017, 2018]).ceiling(2019), new Detour(data, null, [2018, 2019, 2020]).ceiling(2021)];
    for (const value of calm) {
      expect(value).toBeGreaterThan(250e3);
      expect(value).toBeLessThan(360e3);
      expect(all.ceiling(2023)).toBeGreaterThan(3 * value);
    }
  });

  it("before the war no country is in the strongest groups", () => {
    for (const year of [2017, 2018, 2019, 2020, 2021]) expect([...all.withSignal("both", year), ...all.withSignal("large", year)]).toEqual([]);
  });

  it("Belarus can't be seen from 2022, nor the Emirates and Vietnam in 2024", () => {
    for (const year of AFTER) expect(all.unseen("BLR", year)).toBe(true);
    expect(all.unseen("BLR", 2021)).toBe(false);
    for (const place of ["ARE", "VNM"]) expect([2023, 2024].map((year) => all.unseen(place, year))).toEqual([false, true]);
    for (const place of data.sanctioning) for (const year of data.years) expect(all.unseen(place, year)).toBe(false);
  });

  it("the stories hold in the data", () => {
    const eu = monthly(byMonth, "KGZ", null) ?? [];
    const [y2021, y2023, y2025] = [2021, 2023, 2025].map((year) => yearOf(byMonth, eu, year)) as [number, number, number];
    expect(y2023).toBeGreaterThan(10 * y2021);
    expect(y2025).toBeLessThan(y2023 / 2);
    expect(arrived(facts, "KGZ", 2023) ?? 1).toBeLessThan((arrived(facts, "KGZ", 2021) ?? 0) - 0.2);
    const chips = facts.detour("1");
    expect(chips.sold("HKG", 2023) ?? 0).toBeGreaterThan(50 * chips.soldBefore("HKG"));
    const servers = [2023, 2024].map((year) => facts.detour("3A").goods("IND", year).find(({ code }) => code === "847150")?.sold ?? 0) as [number, number];
    expect(servers[1]).toBeGreaterThan(10 * servers[0]);
    const tools = facts.detour("4B");
    expect(tools.sold(CHINA, 2023) ?? 0).toBeGreaterThan(tools.directBefore());
    const bearing = facts.detour("3B").goods("KAZ", 2023).find(({ code }) => code === "848250");
    expect(bearing?.sold ?? 0).toBeGreaterThan(4 * (bearing?.bought ?? Infinity));
    expect(bearing?.soldBefore ?? 0).toBeGreaterThan(bearing?.bought ?? Infinity);
    const armenia = monthly(byMonth, "ARM", null) ?? [];
    expect(byMonth.months[armenia.indexOf(Math.max(...armenia))]).toBe("2026-07");
  });
});

describe("words", () => {
  it("every good and group has a name", () => {
    for (const [code] of data.codes) expect(GOODS[code]).toBeDefined();
    expect(Object.keys(GOODS)).toHaveLength(data.codes.length);
    for (const group of data.groups) expect(GROUPS[group]).toBeDefined();
  });

  it("stories and the About page are complete in both languages", () => {
    for (const lang of ["en", "it"] as const) {
      for (const story of STORIES) expect(story.text(lang, facts)).not.toMatch(/NaN|undefined|Infinity/);
      expect(about(lang, facts)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("both languages have the same placeholders", () => {
    const placeholders = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const { en, it: italian } of Object.values(UI)) expect(placeholders(italian)).toEqual(placeholders(en));
  });

  it("writes money and months", () => {
    expect(money("en", 1_234_000)).toBe("$1.2 billion");
    expect(money("en", 999_700)).toBe("$1.0 billion");
    expect(money("it", 45_000, "€")).toBe("45 milioni di €");
    expect(money("en", 20)).toBe("under $0.1 million");
    expect(monthName("en", "2026-07")).toBe("July 2026");
    expect(monthName("it", "2026-07")).toBe("luglio 2026");
  });
});

describe("chart", () => {
  it("breaks the line where nobody reported", () => {
    expect(linePath([1, null, 2, 3], (step) => step, (value) => value).match(/M/g)).toHaveLength(2);
  });
  it("draws nothing when there was no trade", () => {
    expect(chart({ ends: ["a", "b"], recorded: [0, 0, null], colour: "#000", top: String, label: "" })).toBe("");
  });
});
