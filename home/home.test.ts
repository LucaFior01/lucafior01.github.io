import { mkdirSync, mkdtempSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { describe, expect, it } from "vitest";
import { CATALOGUE, ELSEWHERE, finished, previewPath, type Theme } from "./catalogue";
import { tile, tiles } from "./tiles";

function add(root: string, name: string, themes: Theme[]): void {
  for (const theme of themes) {
    const path = join(root, previewPath(name, theme));
    mkdirSync(dirname(path), { recursive: true });
    writeFileSync(path, "");
  }
}

describe("the catalogue", () => {
  it("fills whole rows of three, with no address used twice", () => {
    expect(CATALOGUE.length % 3).toBe(0);
    expect(new Set(CATALOGUE.map((map) => map.name)).size).toBe(CATALOGUE.length);
  });

  it("shows a map only once it has both pictures, and keeps the order", () => {
    const root = mkdtempSync(join(tmpdir(), "maps-"));
    expect(finished(root)).toEqual([]);
    add(root, "straits", ["light", "dark"]);
    add(root, "tariffmap", ["light", "dark"]);
    add(root, "commuters", ["light"]);
    expect(finished(root).map((map) => map.name)).toEqual(["tariffmap", "straits"]);
  });

  it("has the pictures of the maps that live elsewhere", () => {
    const shown = new Set(finished(join(import.meta.dirname, "..")).map((map) => map.name));
    for (const name of ELSEWHERE) expect(shown).toContain(name);
  });
});

describe("the squares", () => {
  it("links each map to its own address", () => {
    const html = tiles(CATALOGUE);
    for (const { name } of CATALOGUE) expect(html).toContain(`href="/${name}/"`);
  });

  it("keeps a title from being read as HTML", () => {
    expect(tile({ name: "x", title: "<b> & co" })).toContain("&lt;b> &amp; co");
  });
});
