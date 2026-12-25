// Actual trade from trade.bin, expected trade from the model in model.json.
// The Python in pipeline/ explains both.

/** With all goods, or without oil, gas, coal and electricity. */
export type Goods = "all" | "no_fuel";
const GOODS: readonly Goods[] = ["all", "no_fuel"];

interface FittedYear {
  beta: number;
  exporter: (number | null)[];
  importer: (number | null)[];
}

export interface Model {
  years: number[];
  countries: string[];
  encoding: { lowest: number; highest: number; steps: number; unknown: number };
  km: number[];
  silent: number[][];
  goods: Record<Goods, FittedYear[]>;
}

/** Trade in billions of dollars. */
export interface Flow {
  actual: number;
  expected: number;
}

export interface Pair {
  exports: Flow; // from the first country to the second
  imports: Flow;
  total: Flow;
}

export const ratioOf = ({ actual, expected }: Flow): number => actual / expected;

/** Below this many billions, both expected and actual, a gap says little. */
export const SMALL = 0.1;
export const isSmall = ({ actual, expected }: Flow): boolean => Math.max(actual, expected) < SMALL;

export class Trade {
  readonly years: readonly number[];
  readonly countries: readonly string[];
  private readonly place: ReadonlyMap<string, number>;
  private readonly values: Float32Array; // billions, by code

  constructor(
    private readonly model: Model,
    private readonly codes: Uint16Array,
  ) {
    const { years, countries, encoding } = model;
    if (codes.length !== GOODS.length * countries.length ** 2 * years.length) throw new Error("trade.bin does not fit model.json");
    this.years = years;
    this.countries = countries;
    this.place = new Map(countries.map((code, index) => [code, index]));
    const { lowest, highest, steps } = encoding;
    this.values = Float32Array.from({ length: steps + 1 }, (_, code) =>
      code === 0 ? 0 : (lowest * (highest / lowest) ** ((code - 1) / (steps - 1))) / 1e6,
    );
  }

  /** Whether a country has figures that year: the smallest traders are left out. */
  has(country: string, year: number): boolean {
    const index = this.place.get(country);
    const fitted = this.model.goods.all[year - this.first];
    return index !== undefined && fitted !== undefined && (fitted.exporter[index] ?? fitted.importer[index] ?? null) !== null;
  }

  /** Whether a country's figures come only from its partners that year. */
  isSilent(country: string, year: number): boolean {
    return this.model.silent[year - this.first]?.includes(this.place.get(country) ?? -1) ?? false;
  }

  /** Trade between two countries. Null: no figure, because one is left out or neither reported. */
  pair(one: string, other: string, year: number, goods: Goods): Pair | null {
    const a = this.place.get(one);
    const b = this.place.get(other);
    if (a === undefined || b === undefined || a === b || !this.has(one, year) || !this.has(other, year)) return null;
    const exports = this.flow(a, b, year, goods);
    const imports = this.flow(b, a, year, goods);
    if (exports === null || imports === null) return null;
    const total = { actual: exports.actual + imports.actual, expected: exports.expected + imports.expected };
    // Without fuel, a country can have nothing left to trade.
    return total.expected > 0 ? { exports, imports, total } : null;
  }

  private get first(): number {
    return this.years[0] ?? 0;
  }

  private flow(o: number, d: number, year: number, goods: Goods): Flow | null {
    const { countries, encoding, km } = this.model;
    const time = year - this.first;
    const count = countries.length;
    const code = this.codes[((GOODS.indexOf(goods) * count + o) * count + d) * this.years.length + time] ?? encoding.unknown;
    if (code === encoding.unknown) return null;
    const { beta, exporter, importer } = this.model.goods[goods][time] as FittedYear;
    const [high, low] = o > d ? [o, d] : [d, o];
    const distance = km[(high * (high - 1)) / 2 + low] ?? NaN;
    const [a, b] = [exporter[o] ?? null, importer[d] ?? null];
    const expected = a === null || b === null ? 0 : (Math.exp(a + b) * distance ** beta) / 1e6;
    return { actual: this.values[code] ?? 0, expected };
  }
}

/** The file keeps the low bytes of all codes first, then the high ones. */
export function joinBytes(split: Uint8Array): Uint16Array {
  const count = split.length / 2;
  return Uint16Array.from({ length: count }, (_, k) => (split[k] ?? 0) + 256 * (split[count + k] ?? 0));
}

export async function loadTrade(modelUrl: string, tradeUrl: string): Promise<Trade> {
  const [model, packed] = await Promise.all([fetch(modelUrl), fetch(tradeUrl)]);
  if (!model.ok || !packed.ok || packed.body === null) throw new Error("The trade data could not be loaded");
  const unpacked = new Response(packed.body.pipeThrough(new DecompressionStream("gzip")));
  return new Trade((await model.json()) as Model, joinBytes(new Uint8Array(await unpacked.arrayBuffer())));
}
