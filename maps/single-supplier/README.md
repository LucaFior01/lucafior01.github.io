# Relying on one supplier

For chips, batteries and critical minerals: who depends on one country, and what share of their imports would stop if that country stopped selling?

The map: https://lucafior01.github.io/single-supplier/

## Sources

- **Trade:** CEPII, [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), version 202601, [Etalab 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf) licence. Reference: Gaulier, G. and Zignago, S. (2010), CEPII Working Paper 2010-23.
- **Outlines:** Natural Earth, public domain.

## Method

1. Take nine products, for 2012 to 2023. The customs codes are in `pipeline/src/single_supplier/products.py`. Batteries come from BACI's file for the 2012 edition of the codes, the first with a code for lithium-ion ones. The other eight come from the file for the 2007 edition, which is more complete in the early years.
2. A supplier's weight is its share of a country's imports, by value.
3. The EU's 27 members count as one buyer, and trade between them is left out. A button shows them one by one.
4. Switching a supplier off removes its share and nothing else. There are no stocks, new suppliers or prices in it.

Countries importing under $1 million of a product in a year are not coloured. The counts on the page leave out countries that sell more of the product than they buy.

UN trade data doesn't name Taiwan. The map uses "Other Asia, not elsewhere specified", which CEPII calls a reliable proxy.

BACI merges the reports of both partners. When neither country reports, the trade is absent and looks like zero. The file doesn't say who reported, so `silent.py` looks for countries that are all at zero with each other. It finds 27 for 2023, among them Russia and Belarus. It is an inference, not an official list. Their cards carry a note, because what they bought from each other is missing. When these countries still reported, in 2021, that mattered mostly for Belarus.

For batteries, the same gap opens in the first years, because reports made in older codes are not in the 2012 file. In 2012 that concerns about 50 more countries, India and Malaysia among them. The 2007 file has their trade in "other accumulators", the group that then held lithium-ion batteries. There, pairs of countries missing from the 2012 file make up 0.3% of the value in 2012, and 0.05% in 2013. The battery imports of Taiwan and Malaysia for 2012 look too high: they come out at five and eight times those of 2013.

## What the map cannot say

- Who mines or refines. It shows who ships, and some countries mostly resell.
- What a country makes at home.
- What arrives inside other products. This hides much of the world's dependence on Taiwan's chips.

## How it is checked

- **Properties:** shares add up to one, what is sold is what is bought, switching a supplier off removes exactly its share, and a different currency changes nothing.
- **The stories:** their numbers are worked out from the data when the page is read, and tests check that their claims hold.
- **Countries that don't report:** tests check that the rule finds Russia in 2022 and 2023 but not before, and never the largest traders.
- **Against [GeoDep](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=41),** CEPII's database of dependencies: the same method gives the same concentration on 6,616 pairs of country and product, for 2024. Both use BACI, so this checks the sums and not the data. GeoDep's own figures are not in this repository.
- **Against the [US Geological Survey](https://pubs.usgs.gov/periodicals/mcs2026/mcs2026-rare-earths.pdf):** it puts China at 71% of American rare-earth imports for 2021 to 2024. BACI gives 63%.

The last two were done once, by hand, and are not part of the tests. The one with GeoDep used the 2022 edition of the codes, like GeoDep.

## What failed

- **Gallium and germanium.** They share a customs code with niobium, indium and vanadium, so Brazil's niobium would have looked like gallium. Left out.
- **Tracing goods back to their first seller.** Working backwards through countries that resell gave false answers. Italy's magnets came out as 100% Chinese, because trade data doesn't show what Europe makes itself. Counting the EU as one buyer does most of the job without that guess.
- **A colour for every supplier.** With more than three hues, people with colour blindness can't tell them apart. So China, the EU and one more have a colour, and the rest are grey.
- **Recent editions of the codes.** Countries that still reported in an older edition are missing from a newer one's file. The 2017 file has 17% fewer pairs of trading countries for 2017 than the 2012 one, and the 2012 file has 17% fewer for 2012 than the 2007 one. So each product comes from the oldest file that has it. In 2023 the two files used here give nearly the same figures.
- **Starting before 2012.** Lithium-ion batteries had no code of their own.
- **2024.** It is in the downloads, but some countries' reports are still missing.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/). Download BACI [HS07](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS07_V202601.zip) (1.7 GB) and [HS12](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS12_V202601.zip) (1.3 GB) into `raw/`, which git ignores. Leave them zipped.

```
cd maps/single-supplier/pipeline
uv run single-supplier ../raw
uv run pytest
```

It takes about a minute and writes `data/flows.json`.
