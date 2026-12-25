// What each country did with the listed goods: bought from sanctioning countries,
// sold to Russia. Everything the page shows is worked out here, so it can be
// tested without a page. Values are thousands of dollars.

export interface Data {
  source: string;
  years: number[];
  provisional: number;
  sanctioning: string[];
  /** Customs code and position of its group. */
  codes: [string, number][];
  groups: string[];
  sellers: string[];
  /** For each year, the countries whose trade with Russia nobody reported. */
  unseen: Record<string, string[]>;
  /** By country: [code by position, one value per year]. */
  bought: Record<string, number[][]>;
  sold: Record<string, number[][]>;
  /** By country: [group × number of sellers + seller, one value per year]. */
  from: Record<string, number[][]>;
  /** By country: goods outside the list bought from sanctioning countries, one value per year. */
  other: Record<string, number[]>;
}

export interface Monthly {
  months: string[];
  /** By country and group: thousands of euros, one value per month. */
  exports: Record<string, number[][]>;
}

export interface Arrivals {
  years: number[];
  /** What the country says it bought, as a share of what the EU says it sold there. Null: no report. */
  arrived: Record<string, (number | null)[]>;
}

export const RUSSIA = "RUS";
export const CHINA = "CHN";
/** The calm years everything is compared with. */
export const BEFORE: readonly number[] = [2019, 2020, 2021];

/**
 * What a country's trade did. It describes trade and says nothing about guilt.
 * - both: bought more, sold Russia much more, and sales are large next to purchases
 * - large: the same, but it buys so much that the two may be unrelated
 * - sales: only sales to Russia rose
 * - none: sales to Russia didn't rise
 * - china: makes these goods itself, so its own can't be told from the rest
 * - unseen: neither the country nor Russia reported
 */
export type Signal = "both" | "large" | "sales" | "none" | "china" | "unseen" | "sanctioning" | "russia";

export interface Limits {
  /** Sales to Russia count as risen from this many times the average before... */
  sold: number;
  /** ...and this much more, in thousands of dollars. */
  least: number;
  /** Purchases count as risen from this many times the average before. */
  bought: number;
  /** Sales are large when they are at least this share of purchases. */
  share: number;
}
export const LIMITS: Limits = { sold: 2, least: 5000, bought: 1.25, share: 0.1 };

export interface Good {
  code: string;
  sold: number;
  soldBefore: number;
  bought: number;
}

const add = (a: number, b: number): number => a + b;

export class Detour {
  private readonly sanctioning: ReadonlySet<string>;
  private readonly soldBy = new Map<string, Map<number, number[]>>();
  private readonly boughtBy = new Map<string, Map<number, number[]>>();

  /** `group`: only the goods of one group, by position. Null: all of them. */
  constructor(
    private readonly data: Data,
    private readonly group: number | null = null,
    private readonly before: readonly number[] = BEFORE,
  ) {
    this.sanctioning = new Set(data.sanctioning);
    for (const [kind, rows] of [[this.soldBy, data.sold], [this.boughtBy, data.bought]] as const) {
      for (const [place, lines] of Object.entries(rows)) {
        const kept = lines.filter(([code = -1]) => group === null || data.codes[code]?.[1] === group);
        kind.set(place, new Map(kept.map(([code = -1, ...values]) => [code, values])));
      }
    }
  }

  private at(year: number): number {
    const index = this.data.years.indexOf(year);
    if (index < 0) throw new Error(`No data for ${year}`);
    return index;
  }
  private value(values: readonly number[] | undefined, year: number): number {
    return values?.[this.at(year)] ?? 0;
  }
  private usual(values: readonly number[] | undefined): number {
    return this.before.map((year) => this.value(values, year)).reduce(add, 0) / this.before.length;
  }

  /** Nobody reported the country's trade with Russia that year. */
  unseen(place: string, year: number): boolean {
    return this.data.unseen[year]?.includes(place) ?? false;
  }
  isSanctioning(place: string): boolean {
    return this.sanctioning.has(place);
  }

  /** To Russia. Null when nobody reported it: that is not a zero. */
  sold(place: string, year: number): number | null {
    if (this.unseen(place, year)) return null;
    return [...(this.soldBy.get(place)?.values() ?? [])].map((values) => this.value(values, year)).reduce(add, 0);
  }
  soldBefore(place: string): number {
    return [...(this.soldBy.get(place)?.values() ?? [])].map((values) => this.usual(values)).reduce(add, 0);
  }

  /** From sanctioning countries. These always report. */
  bought(place: string, year: number): number {
    return [...(this.boughtBy.get(place)?.values() ?? [])].map((values) => this.value(values, year)).reduce(add, 0);
  }
  boughtBefore(place: string): number {
    return [...(this.boughtBy.get(place)?.values() ?? [])].map((values) => this.usual(values)).reduce(add, 0);
  }

  /** How many times the usual amount of *other* goods the country bought from sanctioning countries. */
  otherGrowth(place: string, year: number): number | null {
    const usual = this.usual(this.data.other[place]);
    return usual > 0 ? this.value(this.data.other[place], year) / usual : null;
  }

  /** The largest sellers among the sanctioning countries. */
  sellers(place: string, year: number): { seller: string; value: number }[] {
    const { sellers } = this.data;
    const totals = new Map<string, number>();
    for (const [key = 0, ...values] of this.data.from[place] ?? []) {
      if (this.group !== null && Math.floor(key / sellers.length) !== this.group) continue;
      const seller = sellers[key % sellers.length] ?? "";
      totals.set(seller, (totals.get(seller) ?? 0) + this.value(values, year));
    }
    return [...totals].map(([seller, value]) => ({ seller, value })).filter(({ value }) => value > 0).sort((a, b) => b.value - a.value);
  }

  signal(place: string, year: number, limits: Limits = LIMITS): Signal {
    if (place === RUSSIA) return "russia";
    if (this.isSanctioning(place)) return "sanctioning";
    if (place === CHINA) return "china";
    const sold = this.sold(place, year);
    if (sold === null) return "unseen";
    const soldBefore = this.soldBefore(place);
    if (sold < limits.sold * soldBefore || sold - soldBefore < limits.least) return "none";
    const bought = this.bought(place, year);
    if (bought < limits.bought * this.boughtBefore(place)) return "sales";
    return sold >= limits.share * bought ? "both" : "large";
  }

  /**
   * The most that could be the same goods passing through: for each code, the smaller of the
   * two rises. Goods can't have come round if purchases, or sales, of that code didn't rise.
   */
  possible(place: string, year: number): number | null {
    if (this.unseen(place, year)) return null;
    let total = 0;
    for (const [code, values] of this.soldBy.get(place) ?? []) {
      const bought = this.boughtBy.get(place)?.get(code);
      const rises = [values, bought].map((each) => this.value(each, year) - this.usual(each));
      total += Math.max(0, Math.min(...rises));
    }
    return total;
  }

  /** Every country's `possible` together, without China. */
  ceiling(year: number): number {
    return this.others()
      .filter((place) => place !== CHINA)
      .map((place) => this.possible(place, year) ?? 0)
      .reduce(add, 0);
  }

  /** Sold to Russia by all sanctioning countries. */
  direct(year: number): number {
    return this.data.sanctioning.map((place) => this.sold(place, year) ?? 0).reduce(add, 0);
  }
  directBefore(): number {
    return this.data.sanctioning.map((place) => this.soldBefore(place)).reduce(add, 0);
  }

  /** A seller's share of everything Russia is recorded as buying. */
  shareOfRussia(place: string, year: number): number {
    const all = [...this.soldBy.keys()].map((each) => this.sold(each, year) ?? 0).reduce(add, 0);
    return all === 0 ? 0 : (this.sold(place, year) ?? 0) / all;
  }

  /** The goods whose sales to Russia rose most. */
  goods(place: string, year: number): Good[] {
    return [...(this.soldBy.get(place) ?? [])]
      .map(([code, values]) => ({
        code: this.data.codes[code]?.[0] ?? "",
        sold: this.value(values, year),
        soldBefore: this.usual(values),
        bought: this.value(this.boughtBy.get(place)?.get(code), year),
      }))
      .filter(({ sold, soldBefore }) => sold > soldBefore)
      .sort((a, b) => b.sold - b.soldBefore - (a.sold - a.soldBefore));
  }

  /** Countries that don't sanction Russia, and trade in these goods. */
  others(): string[] {
    return [...new Set([...this.soldBy.keys(), ...this.boughtBy.keys()])].filter((place) => !this.isSanctioning(place) && place !== RUSSIA);
  }
  withSignal(signal: Signal, year: number, limits: Limits = LIMITS): string[] {
    return this.others().filter((place) => this.signal(place, year, limits) === signal);
  }
}

/** Thousands of euros by month, for all groups or one. Null: Eurostat was not asked about the country. */
export function monthly(data: Monthly, place: string, group: number | null): number[] | null {
  const groups = data.exports[place];
  if (groups === undefined) return null;
  return data.months.map((_, month) => groups.filter((__, index) => group === null || index === group).reduce((sum, values) => sum + (values[month] ?? 0), 0));
}

/** Monthly values added up over a year. */
export function yearOf(data: Monthly, values: readonly number[], year: number): number {
  return values.filter((_, month) => data.months[month]?.startsWith(String(year))).reduce(add, 0);
}
