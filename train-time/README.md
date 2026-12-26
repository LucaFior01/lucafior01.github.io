# Italy by train time

If distance were measured in hours on a train, what would Italy look like? The map colours every town by the fastest train journey from a start the visitor picks, or moves every station to where that time would put it: https://lucafior01.github.io/train-time/

From Rome, Milan is 479 km away and L'Aquila 88 km. Milan takes 2 h 59 min, L'Aquila 3 h 35 min.

## Sources

The map publishes only travel times calculated from the timetables, never the timetables.

| What | Source | Read on | Terms stated |
| --- | --- | --- | --- |
| Trenitalia, Italo | [National archive](https://www.cciss.it/nap/mmtis/public/en/catalog/Dataset/1077621), through deryclem's weekly conversions ([Trenitalia](https://github.com/deryclem/trenitalia-gtfs), [Italo](https://github.com/deryclem/italo-gtfs)) | 10 March 2027 | Archive: "No licence – No contract". Conversions: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) |
| Trenord, Lombardy | [Region of Lombardy](https://www.dati.lombardia.it/d/3z4k-mxz9) | 10 March 2027 | CC BY 4.0 |
| EAV (Naples), Ferrotramviaria (Bari), Ferrovie del Gargano | National archive | 10 March 2027 | "No licence – No contract" |
| Ferrovie Appulo Lucane (Bari to Matera and Potenza) | National archive | 21 October 2026 | "No licence – No contract" |
| ARST, Sardinia's narrow-gauge lines | [Mobility Database](https://mobilitydatabase.org/) copy | 21 October 2026 | None found |
| Regional trains of Emilia-Romagna | [Trenitalia's timetable in PDF](https://www.trenitalia.com/content/dam/trenitalia/allegati/info/orario-digitale/orari-regionali/Regionale_Emilia.pdf) | 10 March 2027 | None found |
| Places of the stations that only the PDF names | [Trainline's list of stations](https://github.com/trainline-eu/stations) | | [ODbL 1.0](https://opendatacommons.org/licenses/odbl/1-0/), so the station places in `data/stations.json` are offered under ODbL too |
| Residents of each town, 31 December 2021 | [ISTAT](https://esploradati.istat.it/databrowser/), dataflow `DF_DCSS_POPRES_SERIES_TV_1` | 26 December 2026 | CC BY 4.0 |
| Town and province boundaries of 1 January 2022 | [ISTAT](https://www.istat.it/storage/cartografia/confini_amministrativi/generalizzati/2022/Limiti01012022_g.zip) | | CC BY 4.0 |

The two files that end in December 2026 are read on an earlier Wednesday. None of the sources endorses the result.

## Rebuild the data

You need [uv](https://docs.astral.sh/uv/) and Node. Download ISTAT's file by hand into `raw/`: its site often refuses scripts. The script downloads the rest. The timetables are replaced by newer ones every week, so a later run will differ a little.

```
cd maps/train-time/pipeline
uv sync
uv run python -m traintime.export   # data/, about two minutes on four cores
uv run pytest
```

The town outlines are those of the commuters map, `maps/commuters/data/towns.topo.json`.

## Method

- **One day.** Wednesday 10 March 2027, chosen because late January has works on the high-speed line from Rome to Naples. Buses that the railways run in place of trains count, and are marked. Metros, trams, other buses and boats don't.
- **Stations.** Stops of different files within 400 m of each other are one station. Stations up to 1.2 km apart are joined on foot, at 5 km/h and with 30% added to the straight line.
- **Fastest journey.** The connection scan algorithm (Dibbelt and others, 2013) reads every train in order of departure and finds the earliest arrival everywhere, for each minute worth leaving at. The shortest journey that leaves between 5:00 and 23:00 and ends within 24 hours counts. Among equals, the one with fewer trains wins, then the one without buses.
- **Changes** take at least 8 minutes.
- **Towns.** A town uses its own station with most long-distance trains. Without one, it uses the nearest within 10 km.
- **Stretching.** Each station keeps its direction from the start. One hour is drawn as 100 km.
- **Circles.** On the stretched map a town's circle has an area proportional to its residents, down to a smallest size. Larger towns are placed first, and a circle that would touch one already placed is drawn as a dot. Zooming in makes room for it.
- **Several destinations.** Up to eight chosen places are shown together with their times.

`data/from/<province>.bin` holds the journeys that start in one province: a row for each of its stations and a column for every station, 16 bits each (11 for minutes, 4 for changes, 1 for a bus). The numbers are stored as differences between neighbours, which halves the compressed size.

## Checks

- **Tests on invented railways:** known answers, and rules that must always hold. Less time for changes never makes a journey slower. Nor does another train. Every journey can be followed train by train, with no change under the minimum.
- **No published journey is faster than 300 km/h** in a straight line. This found two stations that Trenitalia's file puts in the wrong place, corrected in `load.py`.
- **The PDF against Trenitalia's file.** 450 trains running that day are in both. The reader wrongly runs 5 and wrongly drops 4. Of the times both give, 3,840 agree and 11 don't.
- **Thirty journeys against Trenitalia's own planner**, drawn at random: twenty between provincial capitals, ten in Emilia-Romagna with a train from the PDF. Read on 26 December 2026 for 10 March 2027.

| Result | Journeys |
| --- | ---: |
| Same time | 14 |
| One minute apart: the PDF gives the departure from a stop, the planner the arrival | 4 |
| Four minutes longer here, for the same reason | 1 |
| 2 and 3 minutes longer here: the planner accepts changes of 6 minutes | 2 |
| Shorter here: the planner does not sell Italo's trains | 4 |
| Shorter here: the planner does not offer the connection, though its trains exist | 2 |
| 49 to 66 minutes longer here: the planner uses the boat across the Strait of Messina | 3 |

Of the 70 separate trains and buses in those journeys that are not Italo's, 62 have the same times in the planner, 7 differ by 1 to 4 minutes at one end, and one replacement bus, from the PDF, is not in it. The first round also found a real error: the reader ignored notes that limit a stop to part of the year. It was fixed and the journeys were calculated again.

## What came out

| From Rome to | Straight line | Fastest journey | Changes |
| --- | ---: | ---: | ---: |
| Naples | 188 km | 1 h 8 min | 0 |
| Florence | 232 km | 1 h 35 min | 0 |
| Milan | 479 km | 2 h 59 min | 0 |
| Pescara | 154 km | 3 h 33 min | 0 |
| L'Aquila | 88 km | 3 h 35 min, partly by bus | 2 |
| Ancona | 206 km | 3 h 49 min | 0 |
| Bari | 374 km | 4 h 16 min | 0 |
| Palermo | 428 km | 10 h 50 min | 1 |

- Crossing the Apennines is what costs most. L'Aquila to Ascoli Piceno, 58 km, takes 4 h 35 min, a little more than Milan to Naples.
- 19% of all journeys between stations need a replacement bus somewhere.

## What failed, and what the map cannot say

- **Fifteen lines are missing**, because no current timetable file was found. The largest are the Ferrovie del Sud Est in Puglia, whose file in the national archive is empty. The page lists them all, and shows their towns in their own grey.
- **Emilia-Romagna is in no data file.** Its regional trains had to be read from 370 printed pages. The reader cannot use 24 notes that it did not find beside their table, and 11 small stops are left out because their place is not known. At most stops the PDF prints only the departure, so a journey that ends there can look a few minutes too long.
- **Boats don't count, not even across the Strait of Messina.** Trains cross it on a ferry, which is slow. With the fast boat, some journeys to and from Sicily are about an hour shorter.
- **The fastest train may run once a day.** Waiting for it isn't counted.
- **Rare trains give strange journeys.** Where only one train a day fits, the fastest journey can include a night at a station.
- It is the timetable, not real punctuality. It says nothing about prices or about getting to the station.
- One day only. Works move the figures from month to month.
