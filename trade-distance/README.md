# Who trades more than expected

https://lucafior01.github.io/trade-distance/

Which partners does a country trade with far more, or far less, than size and distance predict, and when did that change? Pick a country, and every partner is coloured by actual trade divided by expected trade, for each year from 1995 to 2023.

## The method

A gravity model, fitted separately for each year:

```
expected trade from o to d = A[o] × B[d] × distance[o, d] ^ beta
```

`A` and `B` are set so that each country's expected exports and imports add up to its actual ones. So the map says *with whom* a country trades more than expected, not whether it trades a lot overall. `beta` is about -0.8: 10% farther means about 8% less trade. This is the Poisson regression with exporter and importer effects that is usual in the trade literature. `pipeline/src/tradedistance/gravity.py` solves it in a few lines of numpy, and says how.

Shared borders, language, colonial past and trade deals are left out on purpose: they are explanations, so they should show up on the map.

Everything is fitted twice, with all goods and without fuels (chapter 27 of the customs classification: oil, gas, coal, electricity).

## The data

| What | Source | Licence |
| --- | --- | --- |
| Trade by product, 1995 to 2024 | [CEPII, BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), version 202601, HS92 | Etalab 2.0 |
| Distances weighted by population | [CEPII, Gravity](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=8), version 202211 | Etalab 2.0 |
| Outlines | Natural Earth, in `website/boundaries/` | Public domain |

Choices made with the data:

- **2024 is left out.** It has 7% fewer pairs of countries than 2023, so reports are still missing.
- **Gold, gems and jewellery are left out.** Gold moves between vaults, not to buyers.
- **Countries with under $2 billion of trade in a year are left out** that year. 172 are in for 2023.
- **Taiwan** is the source's "Other Asia, not elsewhere specified", which is mostly Taiwan.
- **Older borders:** Belgium has Luxembourg until 1998, South Africa its customs union until 1999, Serbia has Montenegro until 2005, and Sudan has South Sudan until 2011.
- `pipeline/src/tradedistance/baci_codes.csv` links the source's country codes to the map.

## Missing is not zero

The source merges the reports of both partners, so one is enough. When neither reports, the figure is absent and looks like zero. Russia and Belarus traded $36 billion in 2021 and seem to have traded nothing since.

The file doesn't say who reported. But countries that didn't are all at zero with each other, so `silent.py` looks for such a group in each year. For 2023 it finds 27, among them Russia, Belarus, Iran, Iraq, Algeria and Venezuela. Zeros between two of them become "no data" and are left out of the fit. The rule is an inference: it can miss a country, or catch a small one that really has no trade with the others.

## Run it

The data the page needs is in `data/`. To rebuild it you need [uv](https://docs.astral.sh/uv/) and 4 GB of free disk:

```
cd pipeline
uv sync
uv run tradedistance fetch    # downloads 2.6 GB into ../raw/, then reduces it
uv run tradedistance build    # fits the model and writes ../data/
uv run pytest
```

## How it is checked

- **Properties that must hold:** expected totals equal actual ones, trade that follows the model exactly comes out exactly as expected, and neither the units nor the order of countries matter.
- **Two solvers:** the results match a Poisson regression in statsmodels on invented data. On the real 2019 and 2023 data, before missing reports were taken out, the effect of distance also matched one in pyfixest (-0.82).
- **The page's own arithmetic:** the browser rebuilds expected trade from the model, and a test checks that it adds up for every country.
- **Published studies:** the effect of distance is -0.82 in 2023. Across [159 papers surveyed by Head and Mayer](https://www.cepii.fr/PDF_PUB/wp/2013/wp2013-27.pdf) the middle value is -0.89, or -1.14 for the methods closest to this one. Ours is weaker, and we don't know exactly why.

## What failed, and what the map cannot say

- **The first version took missing reports for zero.** It would have shown Russia and Belarus as having stopped trading.
- **It shows a gap, not a cause.** The explanations in the stories come from other sources.
- **Being off is normal.** Of the pairs with over $1 billion of expected trade in 2023, half are off by 1.65 times or more, up or down.
- **If one partner falls, the others rise partly by arithmetic,** because each country's total is given. The dollars sit beside every ratio for that reason.
- **Goods passing through count as trade.** Switzerland and Slovenia are at 7.7 times expected, much of it medicine moving through a logistics hub.
- **A country that doesn't report has its totals understated,** because its trade with others that don't report is missing.
- Services and trade inside countries are not in the data.
