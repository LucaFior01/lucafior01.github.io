// Actual and expected trade over the years, as a small line chart.

import { escapeHtml } from "../website/shared/words";
import type { Flow } from "./trade";

const WIDTH = 268;
const HEIGHT = 92;
const TOP = 14;
const BOTTOM = 16;

/** The path of a line that breaks where there is no figure. */
export function linePath(values: readonly (number | null)[], x: (index: number) => number, y: (value: number) => number): string {
  return values
    .map((value, k) => {
      if (value === null) return "";
      const start = k === 0 || values[k - 1] === null;
      return `${start ? "M" : "L"}${x(k).toFixed(1)} ${y(value).toFixed(1)}`;
    })
    .join("");
}

export interface Chart {
  years: readonly number[];
  flows: readonly (Flow | null)[];
  year: number;
  colour: string;
  /** The highest value as text. */
  top: (value: number) => string;
  words: { actual: string; expected: string; label: string };
}

export function chart({ years, flows, year, colour, top, words }: Chart): string {
  const highest = Math.max(...flows.flatMap((flow) => (flow === null ? [] : [flow.actual, flow.expected])));
  if (!(highest > 0)) return "";
  const x = (k: number): number => 2 + ((WIDTH - 4) * k) / (years.length - 1);
  const y = (value: number): number => TOP + (HEIGHT - TOP - BOTTOM) * (1 - value / highest);
  const now = x(years.indexOf(year));
  const base = HEIGHT - BOTTOM;
  return `
    <svg class="trade-chart" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${escapeHtml(words.label)}">
      <line class="axis" x1="0" x2="${WIDTH}" y1="${base}" y2="${base}" />
      <line class="now" x1="${now}" x2="${now}" y1="${TOP}" y2="${base}" />
      <path class="expected" d="${linePath(flows.map((flow) => flow?.expected ?? null), x, y)}" />
      <path class="actual" stroke="${colour}" d="${linePath(flows.map((flow) => flow?.actual ?? null), x, y)}" />
      <text x="0" y="9">${escapeHtml(top(highest))}</text>
      <text x="0" y="${HEIGHT - 3}">${years[0]}</text>
      <text x="${WIDTH}" y="${HEIGHT - 3}" text-anchor="end">${years.at(-1)}</text>
    </svg>
    <p class="trade-chart-key"><i style="background:${colour}"></i>${escapeHtml(words.actual)} <i class="dashed"></i>${escapeHtml(words.expected)}</p>`;
}
