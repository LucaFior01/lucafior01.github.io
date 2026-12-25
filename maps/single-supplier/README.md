# Relying on one supplier

For chips, batteries and critical minerals: who depends on one country, and what share of their imports would stop if that country stopped selling?

The map: https://lucafior01.github.io/single-supplier/

## Sources

- **Trade:** CEPII, [BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), version 202601, [Etalab 2.0](https://www.etalab.gouv.fr/wp-content/uploads/2018/11/open-licence.pdf) licence. Reference: Gaulier, G. and Zignago, S. (2010), CEPII Working Paper 2010-23.
- **Outlines:** Natural Earth, public domain.

## Method

1. Take nine products from the 2012 edition of the customs codes, for 2017 to 2023. The codes are in `pipeline/src/single_supplier/products.py`.
2. A supplier's weight is its share of a country's imports, by value.
3. The EU's 27 members count as one buyer, and trade between them is left out. A button shows them one by one.
4. Switching a supplier off removes its share and nothing else. There are no stocks, new suppliers or prices in it.

Countries importing under $1 million of a product in a year are not coloured. The counts on the page leave out countries that sell more of the product than they buy.

UN trade data doesn't name Taiwan. The map uses "Other Asia, not elsewhere specified", which CEPII calls a reliable proxy.

BACI merges the reports of both partners. When neither country reports, the trade is absent and looks like zero. The file doesn't say who reported, so `silent.py` looks for countries that are all at zero with each other. It finds 29 for 2023, among them Russia and Belarus. It is an inference, not an official list. Their cards carry a note, because what they bought from each other is missing. When these countries still reported, in 2021, that mattered mostly for Belarus.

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
- **The 2017 edition of the codes.** The first version of this map used it. Countries that still reported in an older edition are missing from it, so 2017 had 17% fewer pairs of trading countries. The 2012 edition includes them, and the nine products have the same codes in both.
- **2024.** It is in the download, but some countries' reports are still missing.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/). Download [BACI HS12](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS12_V202601.zip) (1.3 GB) into `raw/`, which git ignores. Leave it zipped.

```
cd maps/single-supplier/pipeline
uv run single-supplier ../raw/BACI_HS12_V202601.zip
uv run pytest
```

It takes about half a minute and writes `data/flows.json`.
