import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { EU, MEMBERS, Market, isPartOf, isSilent, type Data } from "./market";
import { trend } from "./trend";
import { PRODUCTS, STORIES, UI, money, summary } from "./words";

const data = JSON.parse(readFileSync(join(import.meta.dirname, "data", "flows.json"), "utf8")) as Data;
const every = PRODUCTS.flatMap(({ id }) => data.years.flatMap((year) => [true, false].map((asOne) => new Market(data, id, year, asOne))));

/** Italy and France buy from each other, from China and from Chile. */
const SMALL: Data = {
  source: "invented",
  years: [2022, 2023],
  countries: ["CHL", "CHN", "FRA", "ITA"],
  editions: { salt: "HS07" },
  silent: { HS07: { "2022": ["CHL"], "2023": [] }, HS12: { "2022": ["ITA"], "2023": [] } },
  flows: { salt: [[3, 2, 0, 5000], [3, 1, 0, 3000], [2, 1, 0, 9000], [2, 0, 0, 3000], [1, 3, 0, 500]] },
};

describe("market", () => {
  it("shares of every buyer add up to one", () => {
    for (const market of every) {
      for (const buyer of market.purchases.keys()) {
        expect(market.suppliers(buyer).reduce((sum, { share }) => sum + share, 0)).toBeCloseTo(1, 9);
      }
    }
  });

  it("what is sold is what is bought", () => {
    const sum = (values: Iterable<number>): number => [...values].reduce((a, b) => a + b, 0);
    for (const market of every) expect(sum(market.sales.values())).toBe(sum(market.purchases.values()));
  });

  it("switching a supplier off removes exactly its share", () => {
    for (const market of every) {
      for (const buyer of market.dependents()) {
        for (const { seller, share } of market.suppliers(buyer).slice(0, 3)) expect(market.lost(buyer, seller)).toBeCloseTo(share, 12);
      }
    }
  });

  it("switching the EU off removes every member's share", () => {
    const market = new Market(data, "cobalt", 2023, false);
    const members = market.suppliers("USA").filter(({ seller }) => MEMBERS.has(seller));
    expect(market.lost("USA", EU)).toBeCloseTo(members.reduce((sum, { share }) => sum + share, 0), 12);
  });

  it("a different currency changes no share", () => {
    const flows = { salt: (SMALL.flows["salt"] ?? []).map(([buyer = 0, seller = 0, ...values]) => [buyer, seller, ...values.map((value) => value * 7)]) };
    const [one, other] = [SMALL, { ...SMALL, flows }].map((each) => new Market(each, "salt", 2023, false));
    expect(other?.suppliers("ITA").map(({ share }) => share)).toEqual(one?.suppliers("ITA").map(({ share }) => share));
  });

  it("as one buyer, the EU doesn't trade with itself", () => {
    const market = new Market(SMALL, "salt", 2023, true);
    expect(market.purchases.has("ITA")).toBe(false);
    expect(market.purchases.get(EU)).toBe(15000);
    expect(market.biggest(EU)).toEqual({ seller: "CHN", value: 12000, share: 0.8 });
    // Alone, Italy seems to depend on France, which itself buys from China.
    expect(new Market(SMALL, "salt", 2023, false).biggest("ITA")?.seller).toBe("FRA");
  });

  it("a year without trade is empty, and an unknown product is an error", () => {
    expect(new Market(SMALL, "salt", 2022, true).purchases.size).toBe(0);
    expect(() => new Market(SMALL, "pepper", 2023, true)).toThrow();
    expect(() => new Market(SMALL, "salt", 1999, true)).toThrow();
  });

  it("looks for missing reports in the product's own edition", () => {
    expect(["CHL", "ITA"].map((code) => isSilent(SMALL, "salt", 2022, code))).toEqual([true, false]);
    expect(isSilent(SMALL, "salt", 2023, "CHL")).toBe(false);
    expect(isSilent(data, "batteries", 2012, "IND")).toBe(true);
    expect(isSilent(data, "chips", 2012, "IND")).toBe(false);
  });

  it("has the EU's 27 members", () => {
    expect(MEMBERS.size).toBe(27);
    for (const member of MEMBERS) expect(data.countries).toContain(member);
    expect(isPartOf("ITA", EU)).toBe(true);
    expect(isPartOf("ITA", "FRA")).toBe(false);
  });
});

describe("words", () => {
  const market = (product: string, year: number): Market => new Market(data, product, year, true);

  it("every product has flows", () => {
    expect(new Set(PRODUCTS.map(({ id }) => id))).toEqual(new Set(Object.keys(data.flows)));
  });

  it("every story can be told in both languages", () => {
    for (const story of STORIES) {
      for (const lang of ["en", "it"] as const) expect(story.text(lang, market)).not.toMatch(/NaN|undefined|Infinity/);
    }
  });

  it("the stories' claims hold in the data", () => {
    expect(market("batteries", 2023).lost(EU, "CHN")).toBeGreaterThan(2 * market("batteries", 2017).lost(EU, "CHN"));
    // China's share fell first, and in 2017 South Korea sold the EU more.
    expect(market("batteries", 2017).lost(EU, "CHN")).toBeLessThan(market("batteries", 2012).lost(EU, "CHN"));
    expect(market("batteries", 2012).biggest(EU)?.seller).toBe("CHN");
    expect(market("batteries", 2017).biggest(EU)?.seller).toBe("KOR");
    const magnets = market("magnets", 2023);
    expect(magnets.lost("JPN", "CHN")).toBeLessThan(Math.min(magnets.lost(EU, "CHN"), magnets.lost("USA", "CHN")));
    const chips = market("chips", 2023);
    expect(chips.lost("USA", "MYS")).toBeGreaterThan(chips.lost("USA", "TWN"));
    expect(chips.dependents().every((buyer) => chips.lost(buyer, "TWN") < 0.5)).toBe(true);
    const lithium = market("lithium", 2023);
    for (const [buyer, seller] of [["CHN", "CHL"], ["KOR", "CHN"], ["JPN", "CHN"]] as const) expect(lithium.biggest(buyer)?.seller).toBe(seller);
  });

  it("both languages have the same placeholders", () => {
    const placeholders = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const { en, it: italian } of Object.values(UI)) expect(placeholders(italian)).toEqual(placeholders(en));
  });

  it("writes money and summaries", () => {
    expect(money("en", 1_234_000)).toBe("$1.2 billion");
    expect(money("it", 45_000)).toBe("45 milioni di $");
    expect(summary("en", new Market(SMALL, "salt", 2023, true), "CHN", () => "China")).toBe("Without China, 1 of 1 countries lose at least half of their imports.");
  });
});

describe("trend", () => {
  const labelled = (current: number): string[] => {
    const points = [2012, 2013, 2014, 2015, 2016].map((year) => ({ year, share: 0.5 }));
    return [...trend(points, current, "#000", "en").matchAll(/labelled">[^]*?trend-year"[^>]*>(\d+)/g)].map((match) => match[1] ?? "");
  };

  it("leaves out the first or last label where it would touch the current one", () => {
    expect(labelled(2014)).toEqual(["2012", "2014", "2016"]);
    expect(labelled(2013)).toEqual(["2013", "2016"]);
    expect(labelled(2016)).toEqual(["2012", "2016"]);
    expect(labelled(2015)).toEqual(["2012", "2015"]);
  });

  it("breaks the line where a year is missing", () => {
    const points = [0.1, null, 0.3, 0.4].map((share, index) => ({ year: 2020 + index, share }));
    const path = /<path d="([^"]*)"/.exec(trend(points, 2023, "#000", "en"))?.[1] ?? "";
    expect(path.match(/M/g)).toHaveLength(2);
    expect(path.match(/L/g)).toHaveLength(1);
  });
});
