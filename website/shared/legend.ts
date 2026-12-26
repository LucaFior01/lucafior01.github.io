// Two kinds of legend: a colour bar drawn to scale, and a key of separate colours.

import type { Scale } from "./colour";
import { common, escapeHtml, type Language } from "./words";

const STEPS = 80;

export interface BarLegend {
  title: string;
  scale: Scale;
  low: number;
  high: number;
  /** Values labelled under the bar, besides the two ends. */
  ticks?: readonly number[];
  format: (value: number) => string;
  /** Words under the two ends: "Cheaper", "Dearer". */
  words?: [string, string];
  /** A value to point at, such as the chosen place's. */
  marked?: number | null;
  noData?: boolean;
}

export function barLegend(lang: Language, legend: BarLegend): string {
  const { low, high, scale, format } = legend;
  const place = (value: number): number => (100 * (Math.min(high, Math.max(low, value)) - low)) / (high - low);
  const stops = Array.from({ length: STEPS + 1 }, (_, k) => `${scale(low + ((high - low) * k) / STEPS)} ${(100 * k) / STEPS}%`);
  const marked = legend.marked ?? null;
  const ticks = (legend.ticks ?? [])
    // A label gives way when it would touch the label of an end.
    .filter((value) => place(value) > 22 && place(value) < 78)
    .map((value) => `<span class="legend-tick" style="left:${place(value)}%">${format(value)}</span>`)
    .join("");
  const noData = legend.noData === false ? "" : `<span class="legend-nodata">${common(lang, "no_data")}</span>`;
  const [left, right] = (legend.words ?? ["", ""]).map(escapeHtml);
  return `
    <p class="legend-title">${escapeHtml(legend.title)}</p>
    <div class="legend-bar" style="background:linear-gradient(90deg, ${stops.join(", ")})">${
      marked === null ? "" : `<span class="legend-marker" style="left:${place(marked)}%"></span>`
    }</div>
    <div class="legend-ticks">
      <span class="legend-tick legend-low">${format(low)}</span>${ticks}<span class="legend-tick legend-high">${format(high)}</span>
    </div>
    <div class="legend-words"><span>${left}</span>${noData}<span>${right}</span></div>`;
}

export interface KeyEntry {
  label: string;
  colour: string;
  hatched?: boolean;
}

export function keyLegend(title: string, entries: readonly KeyEntry[]): string {
  const rows = entries
    .map(({ label, colour, hatched }) => `<li><i class="${hatched === true ? "hatched" : ""}" style="background-color:${colour}"></i>${escapeHtml(label)}</li>`)
    .join("");
  return `<p class="legend-title">${escapeHtml(title)}</p><ul class="legend-key">${rows}</ul>`;
}
