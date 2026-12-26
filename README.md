# Portfolio

Nine interactive maps, in English and Italian: **https://lucafior01.github.io/**

Each map has a folder with its page, its data, the code that prepared the data, and a README on the sources, the method and what the map cannot say.

| Folder | Map |
| --- | --- |
| [popmap](popmap) | [Where people live](https://lucafior01.github.io/popmap/) |
| [tariffmap](tariffmap) | [Who pays for a tariff](https://lucafior01.github.io/tariffmap/) |
| [commuters](commuters) | [Italy redrawn by commuters](https://lucafior01.github.io/commuters/) |
| [trade-distance](trade-distance) | [Who trades more than expected](https://lucafior01.github.io/trade-distance/) |
| [single-supplier](single-supplier) | [Relying on one supplier](https://lucafior01.github.io/single-supplier/) |
| [straits](straits) | [If the straits close](https://lucafior01.github.io/straits/) |
| [train-time](train-time) | [Italy by train time](https://lucafior01.github.io/train-time/) |
| [province-exports](province-exports) | [What each province exports](https://lucafior01.github.io/province-exports/) |
| [sanctions-detour](sanctions-detour) | [The detour around sanctions](https://lucafior01.github.io/sanctions-detour/) |
| [website](website) | The front page, and the code the maps share |

## Run it

You need Node 22 or newer.

```
npm ci
npm run dev         # the front page and seven of the maps, on your computer
npm test            # their tests
npm run build:all   # the finished site with all nine maps, in dist/
```

Popmap and tariffmap were built first, on their own, so each has its own site and commands: see their READMEs.

Every push to `main` publishes the site. Once a month, popmap looks for new population data and opens a pull request if there is any.

## Inside `website/`

| Folder | What it holds |
| --- | --- |
| `home/` | The front page |
| `shared/` | What the maps share: the page, the look, the map drawing, colours, legend, slider, links |
| `boundaries/` | Outlines of countries and regions, with their sources |
| `example/` | A small map with invented figures that uses every shared part. Never published |
| `scripts/` | Building the whole site, checking the Python, taking the front page pictures |

## Add a map

1. Copy `website/example/index.html` and `main.ts` to a new folder `<name>/` at the top. In `index.html`, change the script's address to `/<name>/main.ts`. In `main.ts`, change the `../` imports to `../website/`. The page is then at `/<name>/`.
2. Put the Python that prepares the data in `<name>/pipeline/`, with its own `pyproject.toml` (uv, ruff, mypy, pytest). `website/scripts/check-pipelines.sh` finds and checks it.
3. Keep raw downloads in `<name>/raw/`, which git ignores. Commit only what the page loads, under 3 MB compressed.
4. Write `<name>/README.md`: the question, the sources and licences, the method, and what the map cannot say.
5. Take the front page pictures with `npm run pictures -- <name>`. The script needs Playwright. The map's square appears once both pictures exist. Give it the view as a setting, so that the squares match, and keep the lower sixth free of anything important, because the title goes there:
   - a map of Italy: `"v=12.6,40.7,23.5"`, all of Italy with space around it;
   - a map of the world: `"v=68,27,2.7"`, Eurasia filling the square.

`website/home/catalogue.ts` lists the maps in the order they appear.

## The shared parts

A map creates one `Page` (`website/shared/page.ts`) with its title, its "About" text and a `render` function. The page calls `render` whenever something on screen has to change: the language, the light or dark mode, the place under the pointer or a setting of the map's own. `render` then sets the colours, the legend and the card.

The files are in `website/shared/`.

| File | What it offers |
| --- | --- |
| `map.ts` | Coloured and hatched areas, extra outlines, routes that can cross the date line, markers to press, drawings of the map's own under the areas (`setUnder`) and over everything (`setOver`). For maps of small round spots, `setAllowance` lets a press beside one count |
| `shapes.ts` | Loads outlines, and can join several places into one, such as the EU |
| `colour.ts` | A scale with a neutral middle, a one-way scale, and eight hues for categories |
| `legend.ts`, `slider.ts` | A colour bar, a colour key, and a slider with fixed steps |
| `words.ts` | English and Italian words and numbers. Use `escapeHtml` on any text from data |
| `page.ts` | The page around the map. `onPress` lets a map decide what a press does, for choosing several places |
| `link.ts` | Keeps the view, the chosen place and the map's settings in the address |

A change in `website/shared/` affects every map, so it gets its own pull request.
