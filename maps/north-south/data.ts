// What the page loads, and the questions it asks of it. Two sources that must
// never be mixed in one sum: Felice's table to 2011, and Eurostat's figures.

export type Area = "NW" | "NEC" | "S";
export const AREAS: readonly Area[] = ["NW", "NEC", "S"];

/** GDP per person, Italy = 100, for each year of `years`. */
export interface Source {
  years: number[];
  regions: Record<string, number[]>;
  areas: Record<Area, number[]>;
}

export interface Data {
  history: Source;
  eurostat: Source;
}

export type Mode = "level" | "change";

/** Where Eurostat's own comparison starts: the first year both sources share. */
export const EUROSTAT_BASE = 2001;

/** The years of the slider: Felice's, then Eurostat's latest. */
export function stepsOf({ history, eurostat }: Data): number[] {
  return [...history.years, Math.max(...eurostat.years)];
}

export function sourceOf(data: Data, year: number): Source {
  return data.history.years.includes(year) ? data.history : data.eurostat;
}

/** The year a change is counted from. Eurostat's year is compared with Eurostat's own, whatever was asked. */
export function baseOf(data: Data, year: number, asked: number): number {
  return sourceOf(data, year) === data.history ? asked : EUROSTAT_BASE;
}

/** A region's or an area's figure in a year, from the given source. */
export function valueOf(source: Source, place: string, year: number): number {
  const row = source.regions[place] ?? source.areas[place as Area];
  const value = row?.[source.years.indexOf(year)];
  if (value === undefined) throw new Error(`No figure for ${place} in ${year}`);
  return value;
}

/** What the map colours: the level, or the points gained or lost since the base year. */
export function shownValue(data: Data, place: string, year: number, mode: Mode, asked: number): number {
  const source = sourceOf(data, year);
  const now = valueOf(source, place, year);
  return mode === "level" ? now : now - valueOf(source, place, baseOf(data, year, asked));
}

/** 1 for the highest. Equal figures share a rank. */
export function rankOf(source: Source, place: string, year: number): number {
  const own = valueOf(source, place, year);
  return 1 + Object.keys(source.regions).filter((other) => valueOf(source, other, year) > own).length;
}

/** Regions that were not, or not wholly, in Italy before the First World War. */
const LATE = new Set(["04", "06"]);
export const joinedLater = (region: string, year: number): boolean => LATE.has(region) && year < 1921;

/** Years whose estimates rest on about 26 sectors instead of more than a hundred. */
const THIN = new Set([1871, 1881, 1901, 1921, 1931]);
export const isThin = (year: number): boolean => THIN.has(year);
/** Years over which Felice and Daniele and Malanima disagree. */
export const isDisputed = (year: number): boolean => year <= 1891;

/** Fills {S 1951} with a figure from Felice's table, so that no text can disagree with the data. */
export function fillIn(text: string, history: Source): string {
  return text.replace(/\{(\w+) (\d{4})\}/g, (_, place: string, year: string) => String(valueOf(history, place, Number(year))));
}
