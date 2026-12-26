import { geoArea } from "d3-geo";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import type { Topology } from "topojson-specification";
import { describe, expect, it } from "vitest";
import { hue, HUE_COUNT, oneSided, twoSided, type Theme } from "./colour";
import { barLegend, keyLegend } from "./legend";
import { readLink, writeLink, type Link } from "./link";
import { notesHtml } from "./notes";
import { joined, shapesOf } from "./shapes";
import { COMMON, common, escapeHtml, formatNumber, formatShare } from "./words";

const THEMES: Theme[] = ["light", "dark"];
const folder = join(import.meta.dirname, "..", "boundaries");
const read = (file: string): Topology => JSON.parse(readFileSync(join(folder, file), "utf8")) as Topology;

describe("the link", () => {
  it("gives back what was written", () => {
    const link: Link = { lang: "it", chosen: "ITA", view: { lon: 12.5, lat: -41.25, zoom: 6.5 } };
    expect(readLink(writeLink(link, { y: "2023" }), "en")).toEqual(link);
    expect(new URLSearchParams(writeLink(link, { y: "2023" })).get("y")).toBe("2023");
  });

  it("falls back to the browser's language and the start view when the link is mangled", () => {
    for (const v of ["", "1,2", "1,2,3,4", "a,b,c", "500,0,1", "0,0,0", ",,"]) {
      expect(readLink(`lang=fr&v=${v}`, "it-IT")).toEqual({ lang: "it", chosen: null, view: null });
    }
  });

  it("does not let a map reuse a name that belongs to every link", () => {
    expect(() => writeLink({ lang: "en", chosen: null, view: null }, { c: "x" })).toThrow();
  });
});

describe("colours", () => {
  it("are neutral only in the middle of a two-sided scale, and stop at its ends", () => {
    for (const theme of THEMES) {
      const scale = twoSided([-1, 0, 4], theme);
      expect(new Set([-1, 0, 4].map(scale)).size).toBe(3);
      expect(scale(-9)).toBe(scale(-1));
      expect(scale(9)).toBe(scale(4));
    }
  });

  it("refuse a range that runs backwards", () => {
    expect(() => twoSided([0, 0, 1], "light")).toThrow();
    expect(() => oneSided([2, 1], "light")).toThrow();
  });

  it("differ between categories, and between strengths of one", () => {
    for (const theme of THEMES) {
      const all = Array.from({ length: HUE_COUNT }, (_, k) => [hue(k, theme), hue(k, theme, 0.4)]).flat();
      expect(new Set(all).size).toBe(2 * HUE_COUNT);
    }
  });
});

describe("words", () => {
  it("exist in both languages with the same placeholders", () => {
    const holes = (text: string): string[] => (text.match(/\{\w+\}/g) ?? []).sort();
    for (const { en, it: italian } of Object.values(COMMON)) {
      expect(en && italian).toBeTruthy();
      expect(holes(en)).toEqual(holes(italian));
    }
  });

  it("write numbers as each language does", () => {
    expect(formatNumber("en", 1234.5, { digits: 1 })).toBe("1,234.5");
    expect(formatNumber("it", 1234.5, { digits: 1 })).toBe("1.234,5");
    expect(formatShare("en", 0.125, { digits: 1, signed: true })).toBe("+12.5%");
    expect(formatShare("en", -0.125, { digits: 1 })).toBe("−12.5%");
    expect(formatNumber("en", -0.004, { digits: 2 })).toBe("0.00");
  });

  it("count hidden notes", () => {
    expect(notesHtml("en", true, ["a"])).toContain(common("en", "notes_show_one"));
    expect(notesHtml("en", true, ["a", "b"])).toContain("Show 2 notes");
    expect(notesHtml("en", true, ["secret"])).not.toContain("secret");
    expect(notesHtml("en", false, [])).toBe("");
  });

  it("cannot carry HTML into the page", () => {
    expect(escapeHtml('<b a="1">&')).toBe("&lt;b a=&quot;1&quot;&gt;&amp;");
    expect(keyLegend("t", [{ label: "<i>", colour: "red" }])).toContain("&lt;i&gt;");
  });
});

describe("the colour bar", () => {
  it("puts a marked value where it lies on the scale, and beyond the end at the end", () => {
    const bar = (marked: number): string =>
      barLegend("en", { title: "t", scale: () => "red", low: 0, high: 10, format: String, marked });
    expect(bar(2.5)).toContain('legend-marker" style="left:25%');
    expect(bar(99)).toContain('legend-marker" style="left:100%');
  });
});

describe("the boundary files", () => {
  const files = readdirSync(folder).filter((file) => file.endsWith(".topo.json"));

  it.each(files)("%s: every shape has its own code, a name and a sensible size", (file) => {
    const shapes = shapesOf(read(file));
    expect(new Set(shapes.map(({ id }) => id)).size).toBe(shapes.length);
    for (const { name, feature } of shapes) {
      expect(name.en && name.it).toBeTruthy();
      const area = geoArea(feature);
      expect(area).toBeGreaterThan(0);
      expect(area).toBeLessThan(1); // a shape drawn inside out covers nearly the whole globe
    }
  });

  it("keep Taiwan apart from China", () => {
    const codes = shapesOf(read("world.topo.json")).map(({ id }) => id);
    expect(codes).toContain("TWN");
    expect(codes).toContain("CHN");
  });
});

describe("joining shapes", () => {
  const world = read("world.topo.json");
  const pair = new Set(["FRA", "DEU"]);
  const result = joined(world, (code) => (pair.has(code) ? "PAIR" : null));

  it("replaces the members by one shape of the same area, and leaves the rest", () => {
    const before = shapesOf(world);
    expect(result.length).toBe(before.length - 1);
    const members = before.filter(({ id }) => pair.has(id)).reduce((sum, { feature }) => sum + geoArea(feature), 0);
    const whole = result.find(({ id }) => id === "PAIR");
    expect(geoArea(whole!.feature)).toBeCloseTo(members, 6);
  });
});
