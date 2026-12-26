// Who buys how much of a product from whom, in one year. Everything the page
// shows is worked out here from the flows, so it can be tested without a page.

export interface Data {
  source: string;
  years: number[];
  countries: string[];
  /** For each product, the edition of the customs codes it was taken from. */
  editions: Record<string, string>;
  /** For each edition and year, the countries whose reports seem to be missing from it. */
  silent: Record<string, Record<string, string[]>>;
  /** For each product: [buyer, seller, one value per year], countries by position, thousands of dollars. */
  flows: Record<string, number[][]>;
}

export interface Supplier {
  seller: string;
  value: number;
  share: number;
}

export const EU = "EUU";
/** Places too small to have a shape. */
export const ELSEWHERE = "OTH";
/** Below this, in thousands of dollars a year, one shipment can decide the result. */
export const TOO_LITTLE = 1000;

/** The 27 members of 2023, for every year, so that a change over time is a change in trade. */
export const MEMBERS: ReadonlySet<string> = new Set(
  "AUT BEL BGR HRV CYP CZE DNK EST FIN FRA DEU GRC HUN IRL ITA LVA LTU LUX MLT NLD POL PRT ROU SVK SVN ESP SWE".split(" "),
);

export class Market {
  /** All a country sells to others, and all it buys from them. */
  readonly sales = new Map<string, number>();
  readonly purchases = new Map<string, number>();
  private readonly bought = new Map<string, Map<string, number>>();

  /** `asOne`: the EU is one buyer and one seller, and trade between its members is left out. */
  constructor(
    data: Data,
    product: string,
    year: number,
    readonly asOne: boolean,
  ) {
    const column = data.years.indexOf(year) + 2;
    const flows = data.flows[product];
    if (flows === undefined || column < 2) throw new Error(`No flows for ${product} in ${year}`);
    const names = data.countries.map((code) => (asOne && MEMBERS.has(code) ? EU : code));
    for (const flow of flows) {
      const buyer = names[flow[0] ?? -1];
      const seller = names[flow[1] ?? -1];
      const value = flow[column];
      if (buyer === undefined || seller === undefined || value === undefined) throw new Error("A flow is incomplete");
      if (value === 0 || buyer === seller) continue;
      this.sales.set(seller, (this.sales.get(seller) ?? 0) + value);
      this.purchases.set(buyer, (this.purchases.get(buyer) ?? 0) + value);
      const suppliers = this.bought.get(buyer) ?? new Map<string, number>();
      suppliers.set(seller, (suppliers.get(seller) ?? 0) + value);
      this.bought.set(buyer, suppliers);
    }
  }

  /** From the largest to the smallest. */
  suppliers(buyer: string): Supplier[] {
    const total = this.purchases.get(buyer) ?? 0;
    return [...(this.bought.get(buyer) ?? [])]
      .map(([seller, value]) => ({ seller, value, share: value / total }))
      .sort((a, b) => b.value - a.value || a.seller.localeCompare(b.seller));
  }

  biggest(buyer: string): Supplier | null {
    return this.suppliers(buyer)[0] ?? null;
  }

  /** Whether the country buys enough to say anything about it. */
  judged(buyer: string): boolean {
    return buyer !== ELSEWHERE && (this.purchases.get(buyer) ?? 0) >= TOO_LITTLE;
  }

  /** It sells more of the product than it buys. That doesn't make it safe. */
  netSeller(country: string): boolean {
    return (this.sales.get(country) ?? 0) > (this.purchases.get(country) ?? 0);
  }

  /** Judged countries that buy more than they sell: the ones the counts on the page are about. */
  dependents(): string[] {
    return [...this.purchases.keys()].filter((country) => this.judged(country) && !this.netSeller(country));
  }

  /** The share of a country's imports that stops if `seller` stops selling. */
  lost(buyer: string, seller: string): number {
    const total = this.purchases.get(buyer) ?? 0;
    if (total === 0) return 0;
    let value = 0;
    for (const [name, amount] of this.bought.get(buyer) ?? []) if (isPartOf(name, seller)) value += amount;
    return value / total;
  }

  /** A seller's share of all exports. */
  shareOfSales(seller: string): number {
    let all = 0;
    let own = 0;
    for (const [name, amount] of this.sales) {
      all += amount;
      if (isPartOf(name, seller)) own += amount;
    }
    return own / all;
  }

  /** The largest sellers, for the list of what can be switched off. */
  largestSellers(count: number): string[] {
    return [...this.sales]
      .filter(([name]) => name !== ELSEWHERE)
      .sort(([, a], [, b]) => b - a)
      .slice(0, count)
      .map(([name]) => name);
  }
}

/** Whether a country's own reports seem to be missing, so that its figures come from its partners. */
export function isSilent(data: Data, product: string, year: number, country: string): boolean {
  return data.silent[data.editions[product] ?? ""]?.[year]?.includes(country) ?? false;
}

/** Whether `country` is `whole`, or a member of it when `whole` is the EU. */
export function isPartOf(country: string, whole: string): boolean {
  return country === whole || (whole === EU && MEMBERS.has(country));
}
