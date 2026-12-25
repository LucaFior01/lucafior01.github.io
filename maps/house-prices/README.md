# House prices against incomes

How many years of a local income does an ordinary 80 m² home cost, in each Italian municipality?

**Status:** the page works, on trial data. `data/towns.json` holds 2018 prices and incomes until the second half of 2024 replaces them.

## Sources

- **House prices:** Agenzia delle Entrate – OMI. Its [terms](https://www.agenziaentrate.gov.it/portale/schede/fabbricatiterreni/omi/banche-dati/quotazioni-immobiliari/condizioni-contrattuali-qi-cittadini) allow publishing calculations made from the data if the source is named, but not passing on the database. So this folder holds only our town averages.
- **Incomes:** [Ministero dell'Economia e delle Finanze](https://www1.finanze.gov.it/finanze/analisi_stat/public/index.php?opendata=yes), CC BY 3.0 Italy.
- **Outlines:** [ISTAT](https://www.istat.it/notizia/confini-delle-unita-amministrative-a-fini-statistici-al-1-gennaio-2018-2/), CC BY 4.0. Its 1 January 2022 file, with the seven mergers up to 1 January 2025 applied.

## Method

1. In each zone, take ordinary homes (economic ones where there are none), in the zone's most common condition, at the middle of OMI's price range.
2. A town's price is the plain average of its zones. Rural zones count only where there is nothing else.
3. Years = price × 80 m² ÷ average declared income per taxpayer.

Some provinces quote rents per net square metre and others per gross one. Net rents are multiplied by 0.85 to compare them. That factor is an assumption.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/). Put the downloads in `maps/house-prices/raw/`, which git ignores:

- Prices: log in to the [OMI download service](https://fornituredatiomi.agenziaentrate.gov.it/dati-omi-fe/Home) and ask for "Quotazioni immobiliari", whole of Italy, second half of 2024. The zip's name contains your tax code, so rename it.
- Incomes: "Redditi e principali variabili IRPEF su base comunale", tax year 2024, from the ministry's page above.

```
cd maps/house-prices
node pipeline/outlines.mjs raw/Com01012022_g_WGS84.shp
cd pipeline
uv run house-prices ../raw/PRICES_VALORI.csv ../raw/INCOMES.csv ../data/towns.json
uv run pytest
```

The command lists every town found in only one of the two files.

## What the map cannot say

- Income is per taxpayer, not per household: a couple with two incomes needs about half the years.
- Declared income misses undeclared work and income taxed abroad.
- A small zone counts as much as a large one. The command prints how far the ranking moves if rural zones are included, or if only the centre counts.
- OMI's prices are ranges for ordinary homes, not sales.
- Zones were redrawn in 2014 and 2024, so the map shows one moment and no trend.
