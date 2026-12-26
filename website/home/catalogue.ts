// The maps on the front page, in the order they appear.

import { existsSync } from "node:fs";
import { join } from "node:path";

export interface MapEntry {
  /** The map's folder, and the last part of its address. */
  name: string;
  title: string;
}

export const CATALOGUE: readonly MapEntry[] = [
  { name: "popmap", title: "Where people live" },
  { name: "tariffmap", title: "Who pays for a tariff" },
  { name: "commuters", title: "Italy redrawn by commuters" },
  { name: "trade-distance", title: "Who trades more than expected" },
  { name: "single-supplier", title: "Relying on one supplier" },
  { name: "straits", title: "If the straits close" },
  { name: "train-time", title: "Italy by train time" },
  { name: "province-exports", title: "What each province exports" },
  { name: "sanctions-detour", title: "The detour around sanctions" },
];

export type Theme = "light" | "dark";

/** Where a map keeps its square picture, relative to the repository. */
export function previewPath(name: string, theme: Theme): string {
  const file = theme === "light" ? "preview.jpg" : "preview-dark.jpg";
  return `${name}/${file}`;
}

/** A map is shown once both its pictures are in the repository: a map's last step is adding them. */
export function finished(root: string): MapEntry[] {
  return CATALOGUE.filter(({ name }) =>
    (["light", "dark"] as const).every((theme) => existsSync(join(root, previewPath(name, theme)))),
  );
}
