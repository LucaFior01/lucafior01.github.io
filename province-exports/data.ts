// What the page loads (data/exports.json, made by pipeline/) and the questions it asks of it.

export type Family = "fashion" | "vehicles" | "food" | "medicines" | "machines" | "metals" | "raw" | "other" | "none";

export interface Year {
  year: number;
  /** Italy's exports of each product, in thousands of euros, with those that no province is named for. */
  italy: number[];
  /** For each province, its exports of each product. Empty if the province had no figures of its own yet. */
  provinces: number[][];
  /** For each province, up to five countries that buy most: country, value, country, value... */
  buyers: number[][];
}

export interface District {
  code: string;
  name: string;
  /** ISTAT's number for the main industry. */
  kind: number;
  /** The province of its main town, then any other with at least a quarter of its people. */
  provinces: string[];
}

export interface Data {
  products: [code: string, family: Family, en: string, it: string, officialEn: string, officialIt: string][];
  provinces: string[];
  countries: string[];
  districts: District[];
  years: Year[];
}

export const at = <T>(list: readonly T[], index: number): T => {
  const item = list[index];
  if (item === undefined) throw new Error(`Nothing at ${index}`);
  return item;
};

export const sum = (values: readonly number[]): number => values.reduce((total, value) => total + value, 0);

export interface Line {
  /** Position in the list of products. */
  product: number;
  /** Share of the province's exports. */
  share: number;
}

/** A province's products from the largest. What is no product (supplies, returned goods) counts in the shares but is not listed. */
export function ranked(data: Data, values: readonly number[]): Line[] {
  const total = sum(values);
  if (total <= 0) return [];
  return values
    .map((value, product) => ({ product, share: value / total }))
    .filter(({ product, share }) => share > 0 && at(data.products, product)[1] !== "none")
    .sort((a, b) => b.share - a.share || a.product - b.product);
}

/**
 * The product that most sets a province apart from Italy: the largest value of
 * share × log(share / Italy's share). A ratio alone would pick a tiny export
 * that nobody else sells; this needs the product to be unusual and large.
 * Null if nothing is above Italy's share, as when the two mixes are equal.
 */
export function apart(data: Data, values: readonly number[], italy: readonly number[]): Line | null {
  const whole = sum(italy);
  let best: Line | null = null;
  let score = 1e-9;
  for (const line of ranked(data, values)) {
    const usual = at(italy, line.product) / whole;
    if (usual <= 0) continue;
    const own = line.share * Math.log(line.share / usual);
    if (own > score) [best, score] = [line, own];
  }
  return best;
}

/** Each province's share of Italy's exports of one product. Null: no figures of its own yet. */
export function origins(year: Year, product: number): (number | null)[] {
  const all = at(year.italy, product);
  return year.provinces.map((values) => (values.length === 0 || all <= 0 ? null : at(values, product) / all));
}

/** One product's share of a province's exports, year by year. Null: no figures of its own yet. */
export function history(data: Data, province: number, product: number): (number | null)[] {
  return data.years.map(({ provinces }) => {
    const values = at(provinces, province);
    const total = sum(values);
    return total > 0 ? at(values, product) / total : null;
  });
}
