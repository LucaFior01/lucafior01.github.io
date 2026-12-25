// The three large areas over time, and the chosen region. The years are drawn
// to scale. Eurostat's line starts afresh, so the two sources never join.

import { hue, type Theme } from "../../shared/colour";
import { AREAS, valueOf, type Area, type Data, type Source } from "./data";

const WIDTH = 300;
const HEIGHT = 150;
const LEFT = 26;
const RIGHT = 6;
const TOP = 8;
const BOTTOM = 20;
const LOW = 40;
const HIGH = 170;
const FIRST = 1871;
const LABELLED = [1871, 1911, 1951, 1991];

const HUE: Record<Area, number> = { NW: 1, NEC: 2, S: 0 };
export const areaColour = (area: Area, theme: Theme): string => hue(HUE[area], theme);

export function chart(data: Data, year: number, region: string | null, theme: Theme, spoken: string): string {
  const last = Math.max(...data.eurostat.years);
  const x = (when: number): number => LEFT + ((when - FIRST) / (last - FIRST)) * (WIDTH - LEFT - RIGHT);
  const y = (value: number): number => TOP + ((HIGH - value) / (HIGH - LOW)) * (HEIGHT - TOP - BOTTOM);
  const path = (source: Source, place: string, from: number): string =>
    source.years
      .filter((when) => when >= from)
      .map((when, index) => `${index === 0 ? "M" : "L"}${x(when).toFixed(1)} ${y(valueOf(source, place, when)).toFixed(1)}`)
      .join("");
  const end = Math.max(...data.history.years);
  // Eurostat's line starts just after Felice's ends. Both have 2011, and there they differ.
  const line = (place: string, colour: string, name: string): string =>
    `<path class="ns-line ${name}" stroke="${colour}" d="${path(data.history, place, FIRST)}"/>
     <path class="ns-line ns-eurostat ${name}" stroke="${colour}" d="${path(data.eurostat, place, end + 1)}"/>`;
  const source = data.history.years.includes(year) ? data.history : data.eurostat;
  const dot = (place: string, colour: string): string =>
    `<circle cx="${x(year).toFixed(1)}" cy="${y(valueOf(source, place, year)).toFixed(1)}" r="3.4" fill="${colour}"/>`;
  const ink = "var(--ink)";
  const grid = [50, 100, 150]
    .map((value) => `<line class="ns-grid${value === 100 ? " ns-italy" : ""}" x1="${LEFT}" x2="${WIDTH - RIGHT}" y1="${y(value)}" y2="${y(value)}"/><text x="${LEFT - 5}" y="${y(value) + 3.5}" text-anchor="end">${value}</text>`)
    .join("");
  const years = [...LABELLED, last]
    .map((when) => `<text x="${x(when)}" y="${HEIGHT - 5}" text-anchor="${when === FIRST ? "start" : when === last ? "end" : "middle"}">${when}</text>`)
    .join("");
  return `<svg class="ns-chart" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${spoken}">
    <rect class="ns-other" x="${x(end + 0.5)}" y="${TOP}" width="${x(last) - x(end + 0.5)}" height="${HEIGHT - TOP - BOTTOM}"/>
    ${grid}${years}
    <line class="ns-now" x1="${x(year)}" x2="${x(year)}" y1="${TOP}" y2="${HEIGHT - BOTTOM}"/>
    ${AREAS.map((area) => line(area, areaColour(area, theme), region === null ? "" : "ns-behind")).join("")}
    ${region === null ? "" : line(region, ink, "ns-region")}
    ${AREAS.map((area) => dot(area, areaColour(area, theme))).join("")}${region === null ? "" : dot(region, ink)}
  </svg>`;
}
