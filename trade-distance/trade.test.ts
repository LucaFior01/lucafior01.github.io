import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gunzipSync } from "node:zlib";
import type { Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { shapesOf } from "../website/shared/shapes";
import type { Language } from "../website/shared/words";
import { linePath } from "./chart";
import { formatMoney, formatRatio } from "./format";
import { notesFor } from "./notes";
import { STORIES } from "./stories";
import { joinBytes, ratioOf, Trade, type Goods, type Model } from "./trade";

const read = (file: string): Buffer => readFileSync(join(import.meta.dirname, file));
const model = JSON.parse(read("data/model.json").toString()) as Model;
const trade = new Trade(model, joinBytes(gunzipSync(read("data/trade.bin"))));
const LANGUAGES: Language[] = ["en", "it"];
const GOODS: Goods[] = ["all", "no_fuel"];

describe("the published data", () => {
  it.each(GOODS)("adds up: each country's expected exports are its actual ones (%s)", (goods) => {
    for (const year of [1995, 2010, 2023]) {
      for (const country of trade.countries.filter((code) => trade.has(code, year))) {
        let [actual, expected] = [0, 0];
        for (const partner of trade.countries) {
          const flow = trade.pair(country, partner, year, goods)?.exports;
          actual += flow?.actual ?? 0;
          expected += flow?.expected ?? 0;
        }
        // Values are stored in steps of 0.5%, and effects with four decimals.
        if (actual > 0) expect(Math.abs(expected / actual - 1)).toBeLessThan(0.003);
      }
    }
  });

  it("is the same pair seen from either side", () => {
    const [one, other] = [trade.pair("ITA", "DEU", 2020, "all"), trade.pair("DEU", "ITA", 2020, "all")];
    expect(one?.exports).toEqual(other?.imports);
    expect(one?.total.actual).toBeCloseTo(other?.total.actual ?? NaN, 9);
  });

  it("does not take a missing report for no trade", () => {
    expect(trade.pair("RUS", "BLR", 2021, "all")).not.toBeNull();
    expect(trade.pair("RUS", "BLR", 2023, "all")).toBeNull();
    // These two do report, and don't trade.
    expect(trade.pair("SAU", "ISR", 2023, "all")?.total.actual).toBe(0);
  });

  it("has a shape for every country", () => {
    const world = JSON.parse(read("../website/boundaries/world.topo.json").toString()) as Topology;
    const shapes = new Set(shapesOf(world).map(({ id }) => id));
    expect(trade.countries.filter((code) => !shapes.has(code))).toEqual([]);
  });

  it("has no figure for a country with itself, or for one it does not know", () => {
    expect(trade.pair("ITA", "ITA", 2023, "all")).toBeNull();
    expect(trade.pair("ITA", "XXX", 2023, "all")).toBeNull();
    expect(trade.pair("ITA", "FRA", 1980, "all")).toBeNull();
  });
});

describe("stories", () => {
  it.each(STORIES)("$id has every figure it quotes, in both languages", ({ country, partner, text }) => {
    for (const lang of LANGUAGES) {
      const words = text(lang, (year, goods = "all", other = partner) => {
        const pair = trade.pair(country, other, year, goods);
        expect(pair).not.toBeNull();
        return formatRatio(lang, ratioOf(pair!.total));
      });
      expect(words).not.toContain("NaN");
    }
  });
});

describe("words", () => {
  it("write ratios so that more and less cannot be confused", () => {
    expect(formatRatio("en", 4.13)).toBe("4.1×");
    expect(formatRatio("it", 4.13)).toBe("4,1×");
    expect(formatRatio("en", 1.2)).toBe("120%");
    expect(formatRatio("en", 0.061)).toBe("6%");
    expect(formatRatio("en", 0.0004)).toBe("<1%");
    expect(formatRatio("en", 0)).toBe("0%");
    expect(formatRatio("en", Infinity)).toBe(">100×");
  });

  it("write money in the right unit", () => {
    expect(formatMoney("en", 68.9)).toBe("$69bn");
    expect(formatMoney("en", 1.25)).toBe("$1.3bn");
    expect(formatMoney("it", 0.25)).toBe("250 mln $");
    expect(formatMoney("en", 0)).toBe("$0m");
  });

  it("warn when a country did not report, and when neither did", () => {
    const base = { country: "RUS", year: 2023, goods: "all" as const, name: (code: string) => code };
    expect(notesFor(trade, { ...base, partner: "IND" }).map(({ en }) => en).join()).toContain("RUS does not seem to have reported");
    expect(notesFor(trade, { ...base, partner: "BLR" })[0]?.en).toContain("Neither");
    expect(notesFor(trade, { ...base, partner: "IND", year: 2019 })).toEqual([]);
  });
});

describe("the line chart", () => {
  it("breaks where there is no figure", () => {
    expect(linePath([1, 2, null, 3], (k) => k, (value) => value)).toBe("M0.0 1.0L1.0 2.0M3.0 3.0");
  });
});
