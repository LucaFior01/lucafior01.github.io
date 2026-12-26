# lucafior01.github.io

The front page of my maps: https://lucafior01.github.io/

Two of the maps have repositories of their own: [popmap](https://github.com/LucaFior01/popmap) and [tariffmap](https://github.com/LucaFior01/tariffmap). The others will live here, one folder each under `maps/`.

## Run it

You need Node 22 or newer.

```
npm ci
npm run dev      # the site, on your computer
npm test         # the tests
npm run build    # the finished site, in dist/
```

## What is where

| Folder | What it holds |
| --- | --- |
| `home/` | The front page |
| `shared/` | What every map uses: the page, the look, the map drawing, colours, legend, slider, links |
| `boundaries/` | Outlines of countries and regions, with their sources |
| `maps/<name>/` | One map: its page, its data and the Python that made the data |
| `example/` | A small map with invented figures that uses every shared part. Never published |

## Add a map

1. Copy `example/index.html` and `example/main.ts` to `maps/<name>/`. In `index.html`, change the script's address to `/maps/<name>/main.ts`. In `main.ts`, change the `../` imports to `../../`. The page is then at `/<name>/`.
2. Put the Python that prepares the data in `maps/<name>/pipeline/`, with its own `pyproject.toml` (uv, ruff, mypy, pytest). `scripts/check-pipelines.sh` finds and checks it.
3. Keep raw downloads in `maps/<name>/raw/`, which git ignores. Commit only what the page loads, under 3 MB compressed.
4. Write `maps/<name>/README.md`: the question, the sources and licences, the method, and what the map cannot say.
5. Take the front page pictures with `npm run pictures -- <name>`. The script needs Playwright. The map's square appears once both pictures exist. Give it the view as a setting, so that the squares match, and keep the lower sixth free of anything important, because the title goes there:
   - a map of Italy: `"v=12.6,40.7,23.5"`, all of Italy with space around it;
   - a map of the world: `"v=68,27,2.7"`, Eurasia filling the square.

`home/catalogue.ts` lists the maps in the order they appear.

Every push to `main` publishes the site.

## The shared parts

A map creates one `Page` (`shared/page.ts`) with its title, its "About" text and a `render` function. The page calls `render` whenever something on screen has to change: the language, the light or dark mode, the place under the pointer or a setting of the map's own. `render` then sets the colours, the legend and the card.

| File | What it offers |
| --- | --- |
| `map.ts` | Coloured and hatched areas, extra outlines, routes that can cross the date line, markers to press, drawings of the map's own under the areas (`setUnder`) and over everything (`setOver`). For maps of small round spots, `setAllowance` lets a press beside one count |
| `shapes.ts` | Loads outlines, and can join several places into one, such as the EU |
| `colour.ts` | A scale with a neutral middle, a one-way scale, and eight hues for categories |
| `legend.ts`, `slider.ts` | A colour bar, a colour key, and a slider with fixed steps |
| `words.ts` | English and Italian words and numbers. Use `escapeHtml` on any text from data |
| `page.ts` | The page around the map. `onPress` lets a map decide what a press does, for choosing several places |
| `link.ts` | Keeps the view, the chosen place and the map's settings in the address |

A change in `shared/` affects every map, so it gets its own pull request.
