// Shortest routes over the sea lanes, with some passages closed.

export type Place = [number, number]; // longitude, latitude

/** data/lanes.json. Its format is described in data/README.md. */
export interface LanesFile {
  nodes: number[]; // longitude and latitude in turn
  edges: number[]; // pairs of node numbers
  passages: { id: string; place: Place; edges: number[] }[];
}

const EARTH_KM = 6371.0088;
const RADIANS = Math.PI / 180;

/** Great-circle distance in km. */
export function distance([lon1, lat1]: Place, [lon2, lat2]: Place): number {
  const half =
    Math.sin(((lat2 - lat1) * RADIANS) / 2) ** 2 +
    Math.cos(lat1 * RADIANS) * Math.cos(lat2 * RADIANS) * Math.sin(((lon2 - lon1) * RADIANS) / 2) ** 2;
  return 2 * EARTH_KM * Math.asin(Math.min(1, Math.sqrt(half)));
}

export interface Tree {
  km: Float64Array; // to each node; Infinity where no route is open
  before: Int32Array; // the node before it on the way, or -1
}

export class Lanes {
  readonly size: number;
  readonly passages: LanesFile["passages"];
  // Each node's neighbours, one after the other: those of node n are at start[n] to start[n + 1].
  private readonly start: Int32Array;
  private readonly to: Int32Array;
  private readonly length: Float64Array;
  private readonly edge: Int32Array;

  constructor(private readonly file: LanesFile) {
    this.size = file.nodes.length / 2;
    this.passages = file.passages;
    const count = file.edges.length / 2;
    this.start = new Int32Array(this.size + 1);
    for (const node of file.edges) this.start[node + 1]! += 1;
    for (let n = 0; n < this.size; n += 1) this.start[n + 1]! += this.start[n]!;
    const next = this.start.slice();
    this.to = new Int32Array(2 * count);
    this.length = new Float64Array(2 * count);
    this.edge = new Int32Array(2 * count);
    for (let k = 0; k < count; k += 1) {
      const [u, v] = [file.edges[2 * k]!, file.edges[2 * k + 1]!];
      const km = distance(this.place(u), this.place(v));
      for (const [from, to] of [[u, v], [v, u]] as const) {
        const at = next[from]!;
        next[from] = at + 1;
        this.to[at] = to;
        this.length[at] = km;
        this.edge[at] = k;
      }
    }
  }

  place(node: number): Place {
    return [this.file.nodes[2 * node]!, this.file.nodes[2 * node + 1]!];
  }

  /** The edges no ship may use while these passages are closed: 1 for each. */
  blocked(closed: ReadonlySet<string>): Uint8Array {
    const blocked = new Uint8Array(this.file.edges.length / 2);
    for (const { id, edges } of this.passages) if (closed.has(id)) for (const k of edges) blocked[k] = 1;
    return blocked;
  }

  /** Dijkstra's algorithm: the shortest way from one node to every other. */
  from(source: number, blocked: Uint8Array): Tree {
    const km = new Float64Array(this.size).fill(Infinity);
    const before = new Int32Array(this.size).fill(-1);
    // A binary heap of nodes, the nearest first. A node may be in it more than once.
    const heap: number[] = [source];
    const keys: number[] = [0];
    km[source] = 0;
    while (heap.length > 0) {
      const node = heap[0]!;
      const key = keys[0]!;
      const last = heap.pop()!;
      const lastKey = keys.pop()!;
      if (heap.length > 0) {
        let at = 0;
        for (;;) {
          let child = 2 * at + 1;
          if (child >= heap.length) break;
          if (child + 1 < heap.length && keys[child + 1]! < keys[child]!) child += 1;
          if (keys[child]! >= lastKey) break;
          heap[at] = heap[child]!;
          keys[at] = keys[child]!;
          at = child;
        }
        heap[at] = last;
        keys[at] = lastKey;
      }
      if (key > km[node]!) continue;
      for (let k = this.start[node]!; k < this.start[node + 1]!; k += 1) {
        if (blocked[this.edge[k]!] === 1) continue;
        const other = this.to[k]!;
        const total = key + this.length[k]!;
        if (total >= km[other]!) continue;
        km[other] = total;
        before[other] = node;
        let at = heap.length;
        heap.push(other);
        keys.push(total);
        while (at > 0) {
          const parent = (at - 1) >> 1;
          if (keys[parent]! <= total) break;
          heap[at] = heap[parent]!;
          keys[at] = keys[parent]!;
          at = parent;
        }
        heap[at] = other;
        keys[at] = total;
      }
    }
    return { km, before };
  }

  /** The places passed between two nodes, or null when no route is open. */
  path(from: number, to: number, blocked: Uint8Array): Place[] | null {
    const { km, before } = this.from(from, blocked);
    if (km[to] === Infinity) return null;
    const places: Place[] = [];
    for (let node = to; node !== -1; node = before[node]!) places.push(this.place(node));
    return places.reverse();
  }
}
