// A small line of one share over the years, for the card.

import { formatShare, type Language } from "../website/shared/words";

export interface Point {
  year: number;
  /** Null: too little trade that year to say. The line breaks there. */
  share: number | null;
}

const WIDTH = 264;
const HEIGHT = 92;
const LEFT = 8;
const RIGHT = 8;
const TOP = 18;
const BOTTOM = 18;

export function trend(points: readonly Point[], current: number, colour: string, lang: Language): string {
  const step = (WIDTH - LEFT - RIGHT) / Math.max(1, points.length - 1);
  const x = (index: number): number => LEFT + index * step;
  const y = (share: number): number => TOP + (1 - share) * (HEIGHT - TOP - BOTTOM);
  let path = "";
  let broken = true;
  points.forEach(({ share }, index) => {
    if (share !== null) path += `${broken ? "M" : "L"}${x(index).toFixed(1)} ${y(share).toFixed(1)}`;
    broken = share === null;
  });
  const last = points.length - 1;
  const now = points.findIndex(({ year }) => year === current);
  const anchor = (index: number): string => (index === 0 ? "start" : index === last ? "end" : "middle");
  const marks = points
    .map(({ year, share }, index) => {
      if (share === null) return "";
      const labelled = index === now || ((index === 0 || index === last) && Math.abs(index - now) > 1);
      const text = formatShare(lang, share);
      return `<g class="trend-point${labelled ? " labelled" : ""}">
        <rect x="${(x(index) - step / 2).toFixed(1)}" y="0" width="${step.toFixed(1)}" height="${HEIGHT}" fill="transparent"/>
        <circle cx="${x(index).toFixed(1)}" cy="${y(share).toFixed(1)}" r="${year === current ? 4.5 : 3}" fill="${colour}"/>
        <text x="${x(index).toFixed(1)}" y="${(y(share) - 8).toFixed(1)}" text-anchor="${anchor(index)}">${text}</text>
        <text class="trend-year" x="${x(index).toFixed(1)}" y="${HEIGHT - 4}" text-anchor="${anchor(index)}">${year}</text>
      </g>`;
    })
    .join("");
  const spoken = points.map(({ year, share }) => `${year}: ${share === null ? "–" : formatShare(lang, share)}`).join(", ");
  return `<svg class="trend" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${spoken}">
    <line x1="${LEFT}" x2="${WIDTH - RIGHT}" y1="${y(0)}" y2="${y(0)}" class="trend-base"/>
    <path d="${path}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>${marks}</svg>`;
}
