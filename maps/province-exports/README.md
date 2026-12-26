# What each province exports

What does each of Italy's 107 provinces sell abroad, and how has it changed since 1995? The page colours every province by its biggest export, by what sets it apart from Italy, or by its share of one product: https://lucafior01.github.io/province-exports/

## Sources

All from ISTAT, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The processing is mine and not endorsed by ISTAT. The script downloads everything.

| What | Where |
| --- | --- |
| Exports by province, product and country, 1995 to 2019 | [Foreign trade statistics](https://esploradati.istat.it/coeweb/databrowser/), table `DF_CPA_AT2007_COE_OPT_A_REG_ALL` |
| The same, 2020 to 2025 | Same site, table `DF_DCSE_CPA_ATECO2007_COE_A_Q_CONJ` |
| Industrial districts, 2011 | [ISTAT's list](https://www.istat.it/comunicato-stampa/i-distretti-industriali-anno-2011/), with the outlines of the 2011 labour market areas |
| Boundaries of 1 January 2022 | [`Limiti01012022_g.zip`](https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2022/Limiti01012022_g.zip) |

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/) and Node.

```
cd maps/province-exports/pipeline
uv sync
uv run python -m province_exports.download   # into raw/; the server is slow and often drops a connection, so the script asks again
uv run python -m province_exports.export     # data/exports.json and the outlines
uv run pytest
```

## Method

- **Products** are the groups with three digits of the CPA classification, about 120. ISTAT publishes nothing finer by province. The short names are mine, and `pipeline/province_exports/products.csv` sets them beside the official ones.
- **Biggest export:** the group with the largest share of the province's exports.
- **What sets it apart:** the group with the highest share × log(share ÷ Italy's share). A plain ratio would pick tiny products that nobody else sells.
- **Not ranked:** supplies for ships and planes, returned goods and the like. They still count in the total.
- **Sardinia:** the four provinces abolished in 2016 are added back to Sassari, Nuoro and Cagliari.
- **Checks:** the script stops unless products add up to each province's total, provinces and unassigned exports to Italy, and countries to each province's total. The two ISTAT tables agree exactly for 2020 to 2023, the years they share.
- **Districts:** a card lists a district if the province has its main town or at least a quarter of its people.

## What came out

| | 1995 | 2007 | 2019 | 2025 |
| --- | ---: | ---: | ---: | ---: |
| Provinces whose biggest export is medicines | 0 | 4 | 10 | 15 |
| Medicines, share of Italy's exports | 1.0% | 2.9% | 6.2% | 10.2% |

- In 2025 one product is more than half of exports in 18 provinces. In 45, nothing reaches 20%.
- "Biggest" and "apart" give a different product in 29 provinces.
- Florence went from fabrics to leather goods to medicines, which jumped from 33% of its exports in 2024 to 56% in 2025.
- Computers were Rome's biggest export in 1995: 460 million euros, 19% of Italy's. They peaked at 590 million in 1998 and were 37 million in 2001. The likely reason is IBM's plant at Santa Palomba, which made [AS/400 computers in 1988](https://www.techmonitor.ai/analysis/ibms_as400_the_inside_story/). Its unions wrote [in 1999](https://rsuibmsegrate.altervista.org/1999211e.htm) and [in 2003](https://rsuibmsegrate.altervista.org/2003500sv.htm) that IBM had decided to move that production to Ireland. In 2000 the plant, then assembling and testing servers, was [sold to Celestica](https://ec.europa.eu/competition/mergers/cases/decisions/m1841_en.pdf). The link is my inference: the figures name no companies.
- Four more changes, with their likely causes. These links are inferences too.
  - **Frosinone:** electronic components fell from 37% of exports in 1995 to nothing by 2008. Anagni had [one of the world's big makers of television tubes](https://www.ilfattoquotidiano.it/2012/07/29/economia-e-politica-locale/309589/).
  - **Ascoli Piceno:** medicines went from 1.5 billion euros in 2021 to 9.3 in 2022 and 1.2 in 2025. Bloomberg ties the boom to [Pfizer's plant and the Covid pill Paxlovid](https://www.bnnbloomberg.ca/mysterious-boom-in-italy-s-exports-to-china-was-driven-by-pfizer-anti-covid-drug-1.1927117).
  - **Potenza:** cars went from 3.7 billion euros in 2016 to 382 million in 2025. The Bank of Italy reports [47% less output at Melfi in 2025](https://www.bancaditalia.it/pubblicazioni/economie-regionali/2026/2026-0017/index.html).
  - **Matera and Bari:** furniture fell from 68% and 29% of exports in 2003 to 12% and 7%. The number of firms in the sofa district is [from Linkiesta](https://www.linkiesta.it/2012/03/cosi-hanno-ucciso-lindustria-del-divano-in-puglia/).
- Prato's fabrics fell from 55% to 20%, and clothes have come first since 2018.

ISTAT's early ranking of provinces for 2025 used provisional figures. The map uses the final ones, in billions of euros:

| | Milan | Florence | Turin | Vicenza | Bergamo | Arezzo | Rome |
| --- | ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| Provisional | 56.1 | 34.3 | 26.4 | 22.5 | 20.9 | 18.5 | 14.5 |
| Final | 55.0 | 33.4 | 26.6 | 22.5 | 20.8 | 18.5 | 13.7 |

## What failed, and what the map cannot say

- **No exports by district.** I found no published figures, so the outlines are only a layer. The list is of 2011, the latest I found.
- **The first place is often a near tie.** From 2024 to 2025 it changed in 20 provinces.
- **The data don't explain.** The figures say that medicines jumped in Florence, not why.
- **Where goods are made isn't always known.** Then ISTAT uses the province they were shipped or sold from.
- **Value isn't work.** Refined gold is worth a lot with few jobs behind it, and follows the gold price.
- **Some groups mix different things.** Glasses sit with medical supplies, gold with aluminium and copper.
- **Hidden figures.** To protect single firms, ISTAT counts some provinces' metals, weapons or aircraft under "other metal products" or "engines and pumps", but not in Italy's figures. So from 2019 the provinces' shares of those two groups add up to as much as 106%.
- **Unassigned exports** grew from almost nothing in 1995 to 2.6% in 2025.
- **New provinces.** Monza, Fermo and Barletta-Andria-Trani have figures from 2010, Sud Sardegna from 2018. Before that they are inside their neighbours.
- **Buyers before 2000** miss a few countries: up to 7% of a province's exports, in Sondrio.
- Prices are current. Services, tourism and sales to the rest of Italy are missing.
