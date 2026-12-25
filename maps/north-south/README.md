# North and South since 1871

When did the gap between Italy's North and South open? The map shows GDP per person in the 20 regions, against the Italian average, from 1871 to 2024.

**One file is missing here on purpose.** The figures for 1871 to 2011 are the work of Emanuele Felice, and I have asked for permission to publish them. Until it arrives, `data/history.json` stays out of this repository, the page does not load without it, and this README quotes none of its figures.

## Sources

| What | Source | Terms |
| --- | --- | --- |
| Regions, 1871 to 2011, at today's borders | Emanuele Felice, [The Roots of a Dual Equilibrium](https://ricerca.unich.it/handle/11564/672160), Quaderni di Storia Economica 40, Bank of Italy, 2017, Table 1 | Written permission needed, from the Bank or the author who holds the rights ([terms](https://www.bancaditalia.it/footer/copyright/index.html)) |
| Regions, 2000 to 2024 | Eurostat, [GDP](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_2gdp/default/table) and [population](https://ec.europa.eu/eurostat/databrowser/view/nama_10r_3popgdp/default/table) | Free with credit |
| Outlines | ISTAT, in `boundaries/` | CC BY 4.0 |

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/). Download the paper's PDF into `raw/`.

```
cd maps/north-south/pipeline
uv sync
uv run north-south history ../raw/felice-2017.pdf   # data/history.json, not committed
uv run north-south eurostat                         # data/eurostat.json
uv run pytest
```

## Method

- **Felice's table** is read from the PDF as printed. A row that doesn't have exactly 15 figures stops the script.
- **Eurostat's figures** are GDP divided by population, for each region and for Italy. The three large areas are added up, not averaged. Trento and Bolzano, separate at Eurostat, are joined.
- **The two sources never mix.** They disagree even for the same year, most of all on Lazio. The chart breaks between them, and a change is always counted within one source: for 2024, from Eurostat's own 2001.

## How it was checked

- The table was read twice, with two different PDF readers (pypdf and pdftotext). No figure differed.
- Its columns for 1871, 1911, 1951 and 2001 match those in an [earlier paper](https://ddd.uab.cat/pub/worpap/2013/hdl_2072_222082/UHE2013_08.pdf) by Felice, for all 20 regions.
- Tests check that every area lies between its poorest and richest region, that a change is zero in its starting year, and that the stories say what the table says. The checks on Felice's table run only where the file is present.

## What the map cannot say

- **The start is disputed.** [Daniele and Malanima](https://mpra.ub.uni-muenchen.de/59101/1/MPRA_paper_59101.pdf) find a smaller gap in the 19th century. For the rest the two reconstructions are close.
- **Up to 1951 the figures are estimates.** Those for 1871, 1881, 1901, 1921 and 1931 rest on 26 or 27 sectors, against more than a hundred for the others.
- **Two regions were not, or not wholly, in Italy** before the First World War: Trentino-Alto Adige and Friuli-Venezia Giulia. They are hatched before 1921.
- **GDP per person is what a region produces,** not what its people earn, and it is not corrected for lower prices in the South.
- **When, not why.** Nothing here explains the gap.
