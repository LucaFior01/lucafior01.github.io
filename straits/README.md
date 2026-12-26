# If the straits close

Close Suez, Hormuz, Malacca or nine other passages, in any combination. Whose trade takes the long way round, and whose has no way out?

## Method

1. **Trade by sea.** Trade in goods between every two countries in 2024 (BACI), times the part that goes by sea. That part is published for each country's total exports and imports, not for each pair. The pairs are fitted so that every country's total comes out right, with less by sea between neighbours on the same land.
2. **Coasts.** Each country's ports are grouped into coasts: ports under 700 km apart by sea, with no passage between them. A pair's trade is split over their coasts. Larger ports get more, and so does the coast nearer the other country (in proportion to 1 / distance, the usual finding for trade between countries). The split does not change when a passage closes.
3. **Routes.** The browser finds the shortest way between every two coasts over a network of sea lanes (Dijkstra's algorithm), with the closed passages taken out. Days assume 14 knots.
4. **Countries.** A country's figure is the average length of its routes, weighted by the value of trade, compared with the length when all is open. Trade without any route left is counted apart, as cut off.

Countries without a coast use the ports of one neighbour, chosen by hand (`pipeline/straits/countries.py`).

## What it cannot say

- It measures distance, not money: no prices, freight rates, shortages or queues.
- Nobody changes supplier or port, and nothing moves to trains, trucks or pipelines. Pipelines do carry part of Saudi and Emirati oil around Hormuz.
- The trade is that of 2024. Hormuz has been mostly shut since 28 February 2026.
- The trade data has no Taiwan by name. The map uses "Other Asia, not elsewhere specified".
- The lanes leave out the Kiel Canal, so closing the Danish straits closes the whole Baltic. Arctic routes are taken out.
- 79 small ports could not be placed and are left out.

## Checks

**Against a published model.** Verschuur, Lumma and Hall ([2025](https://doi.org/10.1038/s41467-025-65403-w)) modelled how much trade needs each strait, with ports, roads and shipping costs. `python -m straits.compare` gives, for each passage, the share of the world's sea trade that needs it in both, and the correlation of the countries' shares:

| Passage | This map | The study | Correlation |
| --- | --- | --- | --- |
| Suez | 18.8% | 16.4% | 0.67 |
| Bab el-Mandeb | 18.8% | 16.5% | 0.69 |
| Hormuz | 7.1% | 7.9% | 0.76 |
| Malacca | 20.2% | 21.6% | 0.78 |
| Sunda | 4.2% | 3.5% | 0.75 |
| Lombok | 1.4% | 1.3% | 0.73 |
| Panama | 10.6% | 6.7% | 0.93 |
| Gibraltar | 21.2% | 18.1% | 0.62 |
| Turkish straits | 3.0% | 4.9% | 0.79 |
| Danish straits | 4.2% | 3.4% | 0.89 |
| Taiwan Strait | 24.5% | 21.2% | 0.76 |
| Dover | 14.7% | 16.3% | 0.78 |

The largest gaps for single countries: Oman needs Hormuz for 5% here and 66% there, Poland the Danish straits for 95% and 27%, the United Kingdom Dover for 3% and 44%. The comparison is not fully independent, because the parts that go by sea and the figures for ports come from the same authors.

**Against published distances.** `python -m straits.distances` compares the lengths of routes:

- CERDI-seadistance, 16,247 pairs of countries: the median ratio is 1.00, 54% are within 5% and 88% within 10%.
- 24 routes from NOAA and Chambers's gazetteer: 17 are within 5%. The aim was all of them. The worst are Portland (Maine) to New York, 18% too short, because the lanes cut through the Cape Cod canal; Gibraltar to Port Said, 15% shorter than the gazetteer; and Seattle to Anchorage, 14% too long.

## What failed

- Counting all trade as sea trade overstates every strait: only about half of trade by value goes by sea.
- Weighting by tonnes does not work: some of BACI's quantities are wrong. The map weighs by value.
- Splitting trade by the size of ports alone sent 14% of the world's sea trade through Panama, twice the study's 7%, because too much of the trade between Asia and the United States landed on the far coast. The preference for nearer coasts was added after seeing this. It brings Panama down to 11%, still too much.
- The lanes had two stretches drawn over Siberia, and closing a strait at the wrong spot trapped ports lying inside it. A test now checks that every passage with a way round leaves everyone one.

## Sources

| What | Source | Licence |
| --- | --- | --- |
| Trade between countries, 2024 | [CEPII BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), January 2026 edition | Etalab 2.0 |
| Part of trade that goes by sea, 2022 | Verschuur and Hall, [Zenodo 19663059](https://zenodo.org/records/19663059) | CC BY 4.0 |
| Trade of each port, 2019 | Verschuur, [Zenodo 4146993](https://zenodo.org/records/4146993) | CC BY 4.0 |
| Places of the ports | World Port Index, US National Geospatial-Intelligence Agency, from [tayljordan/ports](https://github.com/tayljordan/ports) | Public domain (the copy: MIT) |
| Ports of countries the above leaves out, distances | [CERDI-seadistance](https://zenodo.org/records/240493) | CC BY 4.0 |
| Sea lanes | Oak Ridge National Laboratory (2000), extended by Eurostat and by the author of [searoute](https://pypi.org/project/searoute/) | None stated for the lines. The package's code: Apache 2.0 |
| Outlines | Natural Earth, see `website/boundaries/` | Public domain |

## Make the data again

Put these in `raw/`, under these names:

- `BACI_HS22_Y2024_V202601.csv` and `country_codes_V202601.csv`
- `country_export_dependency.csv` and `country_import_dependency.csv` (Zenodo 19663059)
- `daily_port_export_sector_weight_value.csv` and `daily_port_import_sector_weight_value.csv` (Zenodo 4146993, 800 MB each)
- `wpi.json`
- `CERDI-seadistance_V1.1.xlsx`, and `used_ports.zip` unpacked into `cerdi/`

Then, in `pipeline/`:

```
uv sync
uv run python -m straits.build      # data/lanes.json and data/trade.json
uv run python -m straits.compare    # data/comparison.json
uv run python -m straits.distances  # prints the check of distances
```

The formats are in [data/README.md](data/README.md).
