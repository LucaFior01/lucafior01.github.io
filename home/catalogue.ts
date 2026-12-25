// The maps on the front page, in the order they appear.

import { existsSync } from "node:fs";
import { join } from "node:path";

export interface MapEntry {
  /** Folder under maps/, and the last part of the address. */
  name: string;
  title: string;
}

/** A map with a page of its own elsewhere on this address, not built from maps/. */
export const ELSEWHERE: ReadonlySet<string> = new Set(["popmap", "tariffmap"]);

export const CATALOGUE: readonly MapEntry[] = [
  { name: "popmap", title: "Where people live" },
  { name: "tariffmap", title: "Who pays for a tariff" },
  { name: "house-prices", title: "House prices against incomes" },
  { name: "commuters", title: "Italy redrawn by commuters" },
  { name: "trade-distance", title: "Who trades more than expected" },
  { name: "single-supplier", title: "Relying on one supplier" },
  { name: "night-lights", title: "Income seen from space" },
  { name: "straits", title: "If the straits close" },
  { name: "north-south", title: "North and South since 1871" },
  { name: "train-time", title: "Italy by train time" },
  { name: "province-exports", title: "What each province exports" },
  { name: "sanctions-detour", title: "The detour around sanctions" },
];

export type Theme = "light" | "dark";

/** Where a map keeps its square picture, relative to the repository. */
export function previewPath(name: string, theme: Theme): string {
  const file = theme === "light" ? "preview.jpg" : "preview-dark.jpg";
  return ELSEWHERE.has(name) ? `home/previews/${name}/${file}` : `maps/${name}/${file}`;
}

/** A map is shown once both its pictures are in the repository: a map's last step is adding them. */
export function finished(root: string): MapEntry[] {
  return CATALOGUE.filter(({ name }) =>
    (["light", "dark"] as const).every((theme) => existsSync(join(root, previewPath(name, theme)))),
  );
}
