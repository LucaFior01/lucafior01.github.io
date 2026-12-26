// Small charts for the card: values by year, with a dashed line for what is
// only possible, and values by month.

import { escapeHtml } from "../website/shared/words";

const WIDTH = 268;
const HEIGHT = 74;
const TOP = 14;
const BOTTOM = 14;

export interface Chart {
  /** The first and last step, written under the ends. */
  ends: [string, string];
  /** Null breaks the line: not reported is not zero. */
  recorded: readonly (number | null)[];
  possible?: readonly (number | null)[];
  /** The step on the map. */
  now?: number;
  colour: string;
  /** Writes the highest value, at the top left. */
  top: (value: number) => string;
  label: string;
}

/** The path of a line that breaks where there is no figure. */
export function linePath(values: readonly (number | null)[], x: (step: number) => number, y: (value: number) => number): string {
  return values
    .map((value, step) => {
      if (value === null) return "";
      const start = step === 0 || values[step - 1] === null;
      return `${start ? "M" : "L"}${x(step).toFixed(1)} ${y(value).toFixed(1)}`;
    })
    .join("");
}

export function chart({ ends, recorded, possible, now, colour, top, label }: Chart): string {
  const highest = Math.max(0, ...[...recorded, ...(possible ?? [])].map((value) => value ?? 0));
  if (highest === 0) return "";
  const x = (step: number): number => 3 + ((WIDTH - 6) * step) / Math.max(1, recorded.length - 1);
  const base = HEIGHT - BOTTOM;
  const y = (value: number): number => TOP + (base - TOP) * (1 - value / highest);
  const current = now === undefined ? null : recorded[now];
  return `<svg class="detour-chart" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${escapeHtml(label)}">
      <line class="axis" x1="0" x2="${WIDTH}" y1="${base}" y2="${base}" />
      ${now === undefined ? "" : `<line class="now" x1="${x(now)}" x2="${x(now)}" y1="${TOP}" y2="${base}" />`}
      ${possible === undefined ? "" : `<path class="possible" stroke="${colour}" d="${linePath(possible, x, y)}" />`}
      <path class="recorded" stroke="${colour}" d="${linePath(recorded, x, y)}" />
      ${now === undefined || current === null || current === undefined ? "" : `<circle cx="${x(now)}" cy="${y(current)}" r="3.5" fill="${colour}" />`}
      <text x="0" y="9">${escapeHtml(top(highest))}</text>
      <text x="0" y="${HEIGHT - 2}">${escapeHtml(ends[0])}</text>
      <text x="${WIDTH}" y="${HEIGHT - 2}" text-anchor="end">${escapeHtml(ends[1])}</text>
    </svg>`;
}
