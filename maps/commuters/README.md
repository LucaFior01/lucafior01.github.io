# Italy redrawn by commuters

If commuters drew the map of Italy, where would it differ from the provinces? An algorithm groups the 7,904 towns only by where people travel to work. The page sets its areas beside the 107 provinces: https://lucafior01.github.io/commuters/

## Sources

All from ISTAT, licence [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). The processing is mine and not endorsed by ISTAT.

| What | File | How to get it |
| --- | --- | --- |
| Commuting matrix for work, 31 December 2021: 19,565,808 people, 523,949 pairs of towns ([page](https://www.istat.it/notizia/matrice-di-pendolarismo-per-lavoro/)) | `matrix_pendoLAVORO_2021.zip` | Downloaded by the script |
| Boundaries of 1 January 2022 | [`Limiti01012022_g.zip`](https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2022/Limiti01012022_g.zip) | By hand, into `raw/` |
| ISTAT's own commuter areas, "sistemi locali del lavoro" 2021 | [`SLL_2021.zip`](https://www.istat.it/wp-content/uploads/2025/09/SLL_2021.zip) | By hand, into `raw/` |

ISTAT's main site often refuses scripts, hence the two manual downloads.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/) and Node.

```
cd maps/commuters/pipeline
uv sync
uv run python -m commuters.fit      # the areas, about 45 minutes on four cores
uv run python -m commuters.export   # data/towns.json, a few seconds
uv run pytest
```

## Method

- **Grouping.** The Leiden algorithm raises modularity: trips inside the areas, less those expected from the towns' sizes alone. It is never told about provinces, regions or distance.
- **Number of areas.** One setting makes the areas finer or coarser. For each step of the slider the script finds the setting that gives that number, runs it from at least 24 random starts, and keeps the best-scoring result among those with exactly that number.
- **Small islands.** Areas with the sea all round and under 5,000 commuters stay alone and are not counted. At 107 there are eight.
- **Uncertain towns.** Each step is run 100 more times with every flow redrawn at random around its size. A town is hatched when it leaves its area's main town, the one with most jobs, in more than 20 runs.
- **What changes.** An area belongs to the province where most of its commuters live. A town counts as changed when that isn't its own.

## What came out

| Areas | Commuters working inside | Towns with another province | Uncertain towns |
| ---: | ---: | ---: | ---: |
| 40 | 97% | 53% | 20% |
| 60 | 94% | 36% | 12% |
| 80 | 92% | 25% | 11% |
| 107 | 89% | 19% | 12% |
| 150 | 85% | 17% | 14% |
| 200 | 82% | 13% | 13% |
| 300 | 78% | 10% | 14% |
| 515 | 72% | 8% | 12% |
| *107 provinces* | 90% | | |
| *ISTAT's 515 areas* | 82% | | |

Larger areas always keep more commuters inside, so compare with the provinces only at 107. At 515 areas, 68% of commuters live where this map and ISTAT's match: in the common part of two areas that are each other's best match. ISTAT's keep more commuters inside at that number because theirs differ more in size, with large cities and their surroundings in one area.

## What failed, and what the map cannot say

- **The algorithm does not beat the provinces at keeping commuters inside.** That is the obvious test, and at 107 areas the provinces hold slightly more. They are less equal in size, which helps: the five largest provinces hold 23% of commuters, the five largest areas 18%.
- **Weak ties can join small neighbours.** Aosta goes with Ivrea although 2% of the valley's commuters work in the province of Turin. Modularity prefers areas of similar weight.
- **With few areas the result is less steady.** See the table.
- **A few areas are not in one piece.** Nothing in the method asks for it.
- **The flows are estimates.** ISTAT models flows between provinces first and then splits them among towns, so the provinces may have left a mark on the data. The altered runs measure chance, not this.
- **One year only.** The 2011 matrix was a full count, so a change since then could be the change of method.
- Work abroad and students are missing.

ISTAT's areas cover the same ground with set rules on size and self-containment. This map adds the slider and the comparison with provinces.
