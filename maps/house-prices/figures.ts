// The sums behind the map: how much of an income a home costs, in each town.

export interface Town {
  id: string; // ISTAT code
  province: string;
  taxpayers: number;
  income: number; // euros a year, average per taxpayer
  price: number; // euros per square metre, average of the town's zones
  cheapest: number; // the same, in its cheapest and dearest zone
  dearest: number;
  rent: number | null; // euros per square metre per month
}

/** data/towns.json, as written by the pipeline. */
export interface TownFile {
  prices: string; // half-year, "2024/2"
  incomes: number; // tax year
  columns: string[];
  rows: (string | number | null)[][];
}

export const COLUMNS = ["istat", "province", "taxpayers", "income", "price", "cheapest", "dearest", "rent"];

export function readTowns(file: TownFile): Map<string, Town> {
  if (file.columns.join() !== COLUMNS.join()) throw new Error("The data file's columns have changed");
  return new Map(
    file.rows.map((row) => {
      const [id, province, taxpayers, income, price, cheapest, dearest, rent] = row as [string, string, number, number, number, number, number, number | null];
      return [id, { id, province, taxpayers, income, price, cheapest, dearest, rent }];
    }),
  );
}

export type Deal = "buy" | "rent";

/** Whose income pays, and for how large a home. A null income is the town's own average. */
export interface Buyer {
  income: number | null;
  size: number; // square metres
}

export const LOCAL: Buyer = { income: null, size: 80 };

/** Years of income to buy, or the share of income that goes on rent. Null where OMI has no rents. */
export function burden(town: Town, deal: Deal, buyer: Buyer): number | null {
  const income = buyer.income ?? town.income;
  if (deal === "buy") return (town.price * buyer.size) / income;
  return town.rent === null ? null : (town.rent * 12 * buyer.size) / income;
}

/** Each town's place in the list, 1 for the least affordable. Equal towns share a place. */
export function ranks(burdens: ReadonlyMap<string, number>): Map<string, number> {
  const sorted = [...burdens].sort(([, a], [, b]) => b - a);
  const places = new Map<string, number>();
  let place = 0;
  let last: number | null = null;
  sorted.forEach(([id, value], index) => {
    if (value !== last) place = index + 1;
    last = value;
    places.set(id, place);
  });
  return places;
}

/** The middle value: half the towns are above it. */
export function median(values: readonly number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  const middle = sorted.length / 2;
  return sorted.length % 2 === 1 ? sorted[Math.floor(middle)]! : (sorted[middle - 1]! + sorted[middle]!) / 2;
}

/** A typed number within limits, or null if it is not one yet. */
export function typed(text: string, low: number, high: number): number | null {
  const value = Number(text);
  return text.trim() !== "" && Number.isFinite(value) && value >= low && value <= high ? value : null;
}
