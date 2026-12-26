# The detour around sanctions

Since 2022 the West no longer sells Russia chips, bearings and machine tools. Which countries started selling them to Russia instead, and how much of that could be Western goods passing through?

The map: https://lucafior01.github.io/sanctions-detour/

It describes trade. A rise in a country's trade doesn't prove that anyone broke the law, and the page names no companies.

## Sources

| What | Source | Licence |
| --- | --- | --- |
| Trade by product, 2017 to 2024 | [CEPII, BACI](https://www.cepii.fr/CEPII/en/bdd_modele/bdd_modele_item.asp?id=37), version 202601, 2012 codes. Gaulier and Zignago (2010) | Etalab 2.0 |
| EU exports by month, 2019 to October 2026 | [Eurostat, DS-045409](https://ec.europa.eu/eurostat/databrowser/view/ds-045409/default/table), downloaded on 25 December 2026 | Reuse with credit |
| Did the goods arrive? | UN Comtrade. Only ratios worked out from it are here | Derived figures, with credit |
| The goods | [Common High Priority List](https://www.gov.uk/government/publications/russia-sanctions-common-high-priority-items-list/russia-sanctions-common-high-priority-items-list), UK government | Open Government Licence 3.0 |
| Outlines | Natural Earth, in `website/boundaries/` | Public domain |

## Method

1. Take the 50 customs codes of the list. They belong to the 2022 edition, so a few are translated to the 2012 one. One is dropped, because its old code also holds solar panels, and two share an old code. That leaves 48.
2. For each country and year, add up what it bought from sanctioning countries and what it sold to Russia. Sanctioning countries are the EU, UK, US, Japan, South Korea, Taiwan, Canada, Australia, New Zealand, Switzerland, Liechtenstein, Norway and Iceland.
3. Compare both with their average in 2019 to 2021, and give the country a colour:
   - **Sales to Russia rose** if they at least doubled and grew by $5 million or more.
   - **Purchases rose** if they grew by a quarter or more.
   - The strongest colour needs both, and sales to Russia of at least a tenth of purchases. Below a tenth, the country buys so much that the two may be unrelated.
4. **The possible detour** takes, for each product, the smaller of the two rises. It is the most that could be the same goods, not an estimate. China is left out, because it makes these goods itself.

The rules are in `detour.ts`, and the page works everything out from `data/`.

## Missing is not zero

Russia stopped publishing its customs data in 2022. BACI needs only one of the two partners to report, so most trade with Russia can still be seen. When neither reports, it is absent and looks like zero.

BACI doesn't say who reported. `silent.py` finds the countries that are all at zero with each other, among them Russia from 2022. The rule misses Belarus in 2022, so a country also counts as missing if it traded with Russia every year until 2021 and then has no trade with it at all. These countries are hatched. In 2024 they include the Emirates and Vietnam, and that year is marked incomplete.

## What the map cannot say

- Whether a product sold to Russia is the one that was bought. That is always an inference.
- Which of China's goods are Western ones sold on.
- What passes through Belarus.
- Smuggling, false labels and goods outside the list.

## How it is checked

- **Properties:** the possible detour never exceeds either flow, the groups of goods add up to the whole, a different currency changes nothing, and a missing report is never a zero.
- **Calm years:** the same sum on 2019 and 2021, each against the years before it, gives $0.28 and $0.35 billion, against $1.4 billion in 2023. So part of the ceiling is noise. No country gets one of the two strongest colours before 2022.
- **Other limits:** with looser or stricter rules, Kazakhstan, Kyrgyzstan and Armenia keep the strongest colour in 2023. Turkey, the Emirates, Oman and Uzbekistan can each move by one step.
- **Everyday goods:** Kyrgyzstan's purchases of the listed goods rose 6.6 times, against 3.4 for goods that are neither machines, vehicles, electronics nor instruments. For Uzbekistan the listed goods rose less than the rest.
- **Did the goods arrive?** In 2021 Kyrgyzstan recorded 66% of what the EU says it sold there, in 2023 only 37%. Georgia stayed between 100% and 119% throughout. The gap fits goods that never arrived, but doesn't show where they went.
- **The stories:** their numbers come from the data when the page is read, and tests check their claims.
- **Against a study, by hand:** [Chupilkin, Javorcik and Plekhanov](https://users.ox.ac.uk/~econ0247/Roundabout.pdf) find that exports of all goods from the EU, UK and US to Armenia and Kyrgyzstan rose by 120% to 252% between March and December 2022, against 2017 to 2021. BACI gives 90% and 160% for the whole year. The direction is the same. Ours is lower, partly because it includes January and February.

## What failed

- **One threshold for everyone.** Hong Kong handles $70 billion of these goods a year. Its sales to Russia, $0.8 billion, vanish in that. So large traders have a colour of their own, and the map says it can't tell.
- **A ceiling with China.** The same sum gives $0.7 billion for China in 2023, but $1.4 billion in the calm year 2021. It says nothing.
- **All other goods as a comparison.** Kyrgyzstan's other purchases rose as fast as the listed ones, because cars and machines, mostly under sanctions too, are among them. The comparison now leaves them out.
- **Two false alarms.** Kazakhstan's bearings look home-made, and Armenia's jump in July 2026 is probably an AI data centre. Both are a story on the page.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/). Download [BACI HS12](https://www.cepii.fr/DATA_DOWNLOAD/baci/data/BACI_HS12_V202601.zip) (1.3 GB) into `raw/`, which git ignores. Leave it zipped.

```
cd sanctions-detour/pipeline
uv run sanctions-detour trade ../raw/BACI_HS12_V202601.zip   # half a minute
uv run sanctions-detour monthly                              # from Eurostat, a minute
uv run sanctions-detour arrivals                             # from UN Comtrade, slow on purpose
uv run pytest
```
