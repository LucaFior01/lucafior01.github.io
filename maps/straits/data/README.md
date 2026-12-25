# The data files

Made by `../pipeline`. Sources and licences are in the [map's README](../README.md).

## lanes.json

The sea lanes as a network. Any map can use it, with `../lanes.ts` to find the shortest routes.

- `nodes`: longitude and latitude in turn. Node `n` is at `nodes[2n]`, `nodes[2n + 1]`.
- `edges`: pairs of nodes in turn. Edge `k` joins `edges[2k]` and `edges[2k + 1]`, both ways. Its length is the great-circle distance.
- `passages`: for each passage its `id`, its `place` (for a marker) and the `edges` that cross it. Closing the passage means not using these.

No Arctic routes and no Kiel Canal.

## trade.json

- `countries`: ISO3 codes. The other lists refer to their positions.
- `gateways`: for a country without a coast, the one whose ports it uses.
- `coasts`: `[country, node, exports, imports]`. The node is one of `lanes.json`; the last two are the coast's shares of the country's port trade.
- `trade`: exporter, importer and value by sea in turn, in tens of thousands of dollars (2024).

## comparison.json

For each passage: the share of the world's sea trade that needs it on this map (`map`) and in the study (`study`), the correlation of the countries' shares, and the same weighted by trade.
