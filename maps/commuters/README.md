# Italy redrawn by commuters

If commuters drew the map of Italy, where would it differ from the provinces? Each of the 7,904 towns joins the centre that draws its commuters. The page sets the resulting areas beside the 107 provinces: https://lucafior01.github.io/commuters/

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
uv run python -m commuters.outlines   # data/towns.topo.json, also read by Italy by train time
uv run python -m commuters.export     # data/towns.json, about four minutes on four cores
uv run pytest
```

## Method

- **Joining.** Every town starts as its own area. The area sending the largest share of its commuters to one other area joins it. Shares are worked out again, and so on, until no area sends more than the chosen share to any other. The slider sets that share, from 35% to 15%.
- **Whole areas, direct trips.** If A sends people to B and B to C, A is with B. It goes with C only when enough commuters from all of B's area work there.
- **Nested.** Each step continues from the one before, so moving the slider joins or splits areas. No town jumps from one centre to another.
- **Smallest centre.** An area with fewer than 5,000 commuters joins the one that draws most of them, whatever the share. Towns on small islands are exempt.
- **Near-ties.** A town is fainter when another area draws at least 80% as many of the people leaving it as its own area does.
- **What changes.** An area belongs to the province where most of its commuters live. A town counts as changed when that isn't its own.
- **Steadiness.** Everything is run 100 more times with each flow redrawn at random around its size. A town is unsteady when it leaves its area's main town in more than 20 runs.

## What came out

| Share | Areas | Commuters working inside | Towns with another province | Near-ties | Match with ISTAT | Unsteady towns |
| ---: | ---: | ---: | ---: | ---: | ---: | ---: |
| 35% | 533 | 82% | 10% | 7% | 78% | 8% |
| 30% | 461 | 84% | 10% | 7% | 79% | 7% |
| 25% | 409 | 86% | 12% | 7% | 79% | 7% |
| 20% | 331 | 88% | 13% | 6% | 76% | 6% |
| 15% | 243 | 91% | 20% | 5% | 68% | 5% |
| *Provinces* | 107 | 90% | | | | |
| *ISTAT's areas* | 515 | 82% | | | | |

At 15% there are more than twice as many areas as provinces, and they still hold slightly more commuters. Pushed down to 107 areas, at a share of about 7.5%, the method holds 95%. That step isn't on the slider because Milan then takes in Bergamo and Vercelli.

The match with ISTAT is the share of commuters living in the common part of two areas that are each other's best match.

## What failed, and what the map cannot say

- **The first version used the wrong method.** It grouped towns with the Leiden algorithm on modularity, which rewards trips above what the areas' sizes predict. Milan is so large that it "should" draw even more people from Pavia than it does, so at 60 areas Pavia went with Alessandria, where 32 of its 25,840 commuters work, and not with Milan, where 3,422 do. At 40 areas Vercelli disappeared into Novara's area. From 150 areas up, Milan and Rome were areas of one town. No setting avoided all three.
- **The share is a choice.** So is the smallest centre: 2,000 or 10,000 commuters instead of 5,000 gives 742 or 275 areas at 25%, though about 90% of commuters still live where the maps match.
- **Large centres grow.** Every town that joins adds to their pull, which is why the slider stops at 15%.
- **Some large towns stand alone.** Altamura and Cerignola keep most of their commuters at home and send few to any one place.
- **A few towns are cut off from their area:** 45 at 25%. Nothing in the method asks for one piece.
- **The flows are estimates.** ISTAT models flows between provinces first and then splits them among towns, so the provinces may have left a mark on the data. The altered runs measure chance, not this.
- **One year only.** The 2011 matrix was a full count, so a change since then could be the change of method.
- Work abroad and students are missing.

ISTAT's areas cover the same ground with set rules on size and self-containment. This map adds the slider, the near-ties and the comparison with provinces.
