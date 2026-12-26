// A small line of one product's share of a province's exports, 1995 to 2025.

import { formatShare, type Language } from "../website/shared/words";

const WIDTH = 264;
const HEIGHT = 84;
const SIDE = 8;
const TOP = 20;
const BOTTOM = 18;

export function trend(years: readonly number[], shares: readonly (number | null)[], current: number, colour: string, lang: Language): string {
  const last = years.length - 1;
  const high = Math.max(0.05, ...shares.map((share) => share ?? 0));
  const x = (index: number): number => SIDE + (index * (WIDTH - 2 * SIDE)) / Math.max(1, last);
  const y = (share: number): number => TOP + (1 - share / high) * (HEIGHT - TOP - BOTTOM);
  let path = "";
  let broken = true;
  shares.forEach((share, index) => {
    if (share !== null) path += `${broken ? "M" : "L"}${x(index).toFixed(1)} ${y(share).toFixed(1)}`;
    broken = share === null;
  });
  const now = years.indexOf(current);
  const first = shares.findIndex((share) => share !== null);
  // Labels too close to the chosen year give way to it.
  const labelled = [first, last].filter((index) => index >= 0 && Math.abs(index - now) > 6).concat(now);
  const marks = labelled
    .map((index) => {
      const share = shares[index] ?? null;
      const anchor = x(index) < 40 ? "start" : x(index) > WIDTH - 40 ? "end" : "middle";
      const label = `<text class="trend-year" x="${x(index).toFixed(1)}" y="${HEIGHT - 4}" text-anchor="${anchor}">${years[index] ?? ""}</text>`;
      if (share === null) return label;
      return `<circle cx="${x(index).toFixed(1)}" cy="${y(share).toFixed(1)}" r="${index === now ? 4 : 2.5}" fill="${colour}"/>
        <text x="${x(index).toFixed(1)}" y="${(y(share) - 8).toFixed(1)}" text-anchor="${anchor}">${formatShare(lang, share)}</text>${label}`;
    })
    .join("");
  const spoken = labelled.map((index) => `${years[index] ?? ""}: ${typeof shares[index] === "number" ? formatShare(lang, shares[index]) : "–"}`).join(", ");
  return `<svg class="trend" viewBox="0 0 ${WIDTH} ${HEIGHT}" role="img" aria-label="${spoken}">
    <line x1="${SIDE}" x2="${WIDTH - SIDE}" y1="${y(0)}" y2="${y(0)}" class="trend-base"/>
    <path d="${path}" fill="none" stroke="${colour}" stroke-width="2" stroke-linejoin="round"/>${marks}</svg>`;
}
