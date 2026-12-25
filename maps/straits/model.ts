// What closing passages does to each country's sea trade.

import { Lanes, type LanesFile } from "./lanes";

/** data/trade.json. Its format is described in data/README.md. */
export interface TradeFile {
  countries: string[];
  /** For a country without a coast: the one whose ports it uses. */
  gateways: Record<string, string>;
  coasts: [country: number, node: number, out: number, into: number][];
  trade: number[]; // exporter, importer and value, in turn
}

export interface Partner {
  code: string;
  /** Trade by sea with this partner, in dollars. */
  value: number;
  /** The average way before and now, in km, over the trade that still has one. */
  before: number;
  now: number;
  /** The part of the value left without a route. */
  cut: number;
}

export interface Effect {
  value: number;
  /** How much longer the average way is: 0.25 is a quarter longer. Counts only trade that still has a route. */
  longer: number;
  before: number;
  now: number;
  /** Shares of the country's sea trade. */
  detoured: number;
  cut: number;
}

export const DOLLARS = 10_000; // the unit of TradeFile.trade
export const KNOTS = 14;
const KM_PER_DAY = KNOTS * 1.852 * 24;
export const days = (km: number): number => km / KM_PER_DAY;
/** Two coasts closer than this count as this far apart when trade is split between coasts. */
const NEAREST_KM = 200;
/** A detour under this many km is rounding, not a detour. */
const LEAST = 1;

interface Coast {
  node: number;
  out: number;
  into: number;
}

/** Sums over a set of flows. */
class Sum {
  value = 0;
  open = 0;
  before = 0; // value times km, of the trade that still has a route
  now = 0;
  detoured = 0;
  cut = 0;

  add(value: number, before: number, now: number): void {
    this.value += value;
    if (now === Infinity) {
      this.cut += value;
      return;
    }
    this.open += value;
    this.before += value * before;
    this.now += value * now;
    if (now > before + LEAST) this.detoured += value;
  }

  get effect(): Effect {
    const { value, open } = this;
    return {
      value,
      longer: this.before > 0 ? this.now / this.before - 1 : 0,
      before: open > 0 ? this.before / open : 0,
      now: open > 0 ? this.now / open : 0,
      detoured: value > 0 ? this.detoured / value : 0,
      cut: value > 0 ? this.cut / value : 0,
    };
  }
}

export interface Outcome {
  closed: ReadonlySet<string>;
  effects: Map<string, Effect>;
  world: Effect;
  /** Km between coasts, by their numbers: from * coasts + to. */
  km: Float64Array;
}

const pause = (): Promise<void> => new Promise((resolve) => setTimeout(resolve));

export class Model {
  readonly lanes: Lanes;
  private readonly coasts: Coast[];
  private readonly of: number[][]; // each country's coasts
  private readonly sources: number[]; // different nodes
  private readonly place: number[]; // each coast's position in `sources`
  private open: Float64Array | null = null; // km with nothing closed

  constructor(
    lanes: LanesFile,
    readonly file: TradeFile,
  ) {
    this.lanes = new Lanes(lanes);
    this.coasts = file.coasts.map(([, node, out, into]) => ({ node, out, into }));
    this.of = file.countries.map((code) => {
      const own = file.countries.indexOf(file.gateways[code] ?? code);
      return file.coasts.flatMap(([country], k) => (country === own ? [k] : []));
    });
    this.sources = [...new Set(this.coasts.map(({ node }) => node))];
    this.place = this.coasts.map(({ node }) => this.sources.indexOf(node));
  }

  /** The effects of closing these passages. It stops early, with null, once `stale` says the answer is no longer wanted. */
  async run(closed: ReadonlySet<string>, stale: () => boolean = () => false): Promise<Outcome | null> {
    this.open ??= await this.distances(new Set(), stale);
    if (this.open === null) return null;
    const km = closed.size === 0 ? this.open : await this.distances(closed, stale);
    if (km === null) return null;
    const { countries, trade } = this.file;
    const sums = countries.map(() => new Sum());
    const world = new Sum();
    for (let k = 0; k < trade.length; k += 3) {
      const [from, to] = [trade[k]!, trade[k + 1]!];
      this.split(from, to, trade[k + 2]! * DOLLARS, km, (value, before, now) => {
        sums[from]!.add(value, before, now);
        sums[to]!.add(value, before, now);
        world.add(value, before, now);
      });
    }
    return { closed, km, world: world.effect, effects: new Map(countries.map((code, k) => [code, sums[k]!.effect])) };
  }

  /** One country's trade with each partner, the largest first. */
  partners(code: string, { km }: Outcome): Partner[] {
    const { countries, trade } = this.file;
    const own = countries.indexOf(code);
    const sums = new Map<number, Sum>();
    for (let k = 0; k < trade.length; k += 3) {
      const [from, to] = [trade[k]!, trade[k + 1]!];
      if (from !== own && to !== own) continue;
      const other = from === own ? to : from;
      const sum = sums.get(other) ?? new Sum();
      sums.set(other, sum);
      this.split(from, to, trade[k + 2]! * DOLLARS, km, (value, before, now) => sum.add(value, before, now));
    }
    return [...sums]
      .map(([other, sum]) => {
        const { value, before, now, cut } = sum.effect;
        return { code: countries[other]!, value, before, now, cut };
      })
      .sort((a, b) => b.value - a.value);
  }

  /**
   * The two coasts to draw a route between, as nodes of the lanes: those that
   * carry most of the trade between two countries. Coasts whose way has
   * changed come first, if together they carry at least a tenth of it.
   */
  busiest(a: string, b: string, km: Float64Array): [number, number] | null {
    const { countries, trade } = this.file;
    const [first, second] = [countries.indexOf(a), countries.indexOf(b)];
    const carried = new Map<string, { nodes: [number, number]; value: number; changed: boolean }>();
    for (let k = 0; k < trade.length; k += 3) {
      const [from, to] = [trade[k]!, trade[k + 1]!];
      if (!((from === first && to === second) || (from === second && to === first))) continue;
      this.shares(from, to, (p, q, share) => {
        const [here, there] = from === first ? [p, q] : [q, p];
        const key = `${here},${there}`;
        const so_far = carried.get(key)?.value ?? 0;
        const at = this.between(p, q);
        carried.set(key, {
          nodes: [this.coasts[here]!.node, this.coasts[there]!.node],
          value: so_far + share * trade[k + 2]!,
          changed: km[at]! > this.open![at]! + LEAST,
        });
      });
    }
    const routes = [...carried.values()].sort((x, y) => y.value - x.value);
    const changed = routes.filter((route) => route.changed);
    const sum = (list: { value: number }[]): number => list.reduce((total, { value }) => total + value, 0);
    return (sum(changed) >= sum(routes) / 10 ? (changed[0] ?? routes[0]) : routes[0])?.nodes ?? null;
  }

  /** Every pair of coasts two countries trade between, with its share of their trade. */
  private shares(from: number, to: number, each: (p: number, q: number, share: number) => void): void {
    // A coast gets more of the trade the larger it is and the closer to the other end, as with trade between countries.
    const weight = (p: number, q: number): number =>
      (this.coasts[p]!.out * this.coasts[q]!.into) / Math.max(NEAREST_KM, this.open![this.between(p, q)]!);
    let total = 0;
    for (const p of this.of[from]!) for (const q of this.of[to]!) total += weight(p, q);
    if (total === 0) return;
    for (const p of this.of[from]!) for (const q of this.of[to]!) each(p, q, weight(p, q) / total);
  }

  /** Where the way between two coasts is found in a list of distances. */
  private between(p: number, q: number): number {
    return this.place[p]! * this.sources.length + this.place[q]!;
  }

  private split(from: number, to: number, value: number, km: Float64Array, each: (value: number, before: number, now: number) => void): void {
    this.shares(from, to, (p, q, share) => {
      if (share === 0) return;
      const at = this.between(p, q);
      each(value * share, this.open![at]!, km[at]!);
    });
  }

  private async distances(closed: ReadonlySet<string>, stale: () => boolean): Promise<Float64Array | null> {
    const { sources, lanes } = this;
    const blocked = lanes.blocked(closed);
    const km = new Float64Array(sources.length ** 2);
    let last = performance.now();
    for (const [row, source] of sources.entries()) {
      const tree = lanes.from(source, blocked);
      sources.forEach((other, column) => (km[row * sources.length + column] = tree.km[other]!));
      // Let the page breathe, so it stays usable on a slow phone.
      if (performance.now() - last < 12) continue;
      await pause();
      if (stale()) return null;
      last = performance.now();
    }
    return km;
  }
}
