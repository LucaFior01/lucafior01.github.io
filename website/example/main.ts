// A small map that uses every shared part, with invented figures. Copy it to
// start a new one. It runs with `npm run dev` at /website/example/ and is never published.

import worldUrl from "../boundaries/world.topo.json?url";
import { hue, twoSided } from "../shared/colour";
import { barLegend, keyLegend } from "../shared/legend";
import type { Fill } from "../shared/map";
import { Page, start } from "../shared/page";
import { joined, loadTopology, shapesOf } from "../shared/shapes";
import { Slider } from "../shared/slider";
import { formatShare } from "../shared/words";

const FOUNDERS = new Set(["ITA", "FRA", "DEU", "BEL", "NLD", "LUX"]);
const YEARS = [2020, 2021, 2022, 2023];

/** An invented figure between -40% and +60%. Some places have none. */
function figure(id: string, year: number): number | null {
  const seed = [...id].reduce((sum, letter) => sum * 31 + letter.charCodeAt(0), year * 7) % 101;
  return seed > 92 ? null : seed / 92 - 0.4;
}

start(async () => {
  const world = await loadTopology(worldUrl);
  const separate = shapesOf(world);
  const together = joined(world, (code) => (FOUNDERS.has(code) ? "SIX" : null), { SIX: { en: "The Six", it: "I Sei" } });
  const query = new URLSearchParams(window.location.search);
  let year = YEARS.find((step) => String(step) === query.get("y")) ?? 2023;
  let asOne = query.get("one") === "1";
  let closed = false;

  const slider = new Slider({
    steps: YEARS,
    start: year,
    text: String,
    label: (lang) => (lang === "it" ? "Anno" : "Year"),
    playEvery: 900,
    onChange: (step) => {
      year = step;
      page.changed();
    },
  });
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.addEventListener("click", () => {
    asOne = !asOne;
    page.setShapes(asOne ? together : separate);
  });

  const page: Page = new Page({
    title: { en: "Example map", it: "Mappa di esempio" },
    intro: { en: "Invented figures, to try the shared parts.", it: "Numeri inventati, per provare le parti comuni." },
    home: { lon: 11, lat: 15, zoom: 1 },
    about: (lang) => (lang === "it" ? "<p>Numeri inventati.</p>" : "<p>Invented figures.</p>"),
    settings: () => ({ y: String(year), one: asOne ? "1" : "" }),
    onMarker: () => {
      closed = !closed;
      page.changed();
    },
    table: () => ({ file: "example.csv", rows: [["code", "figure"], ...separate.map(({ id }) => [id, figure(id, year) ?? ""])] }),
    render: ({ lang, theme, shown, map }) => {
      const scale = twoSided([-0.4, 0, 0.6], theme);
      const fills = new Map<string, Fill>();
      for (const { id } of asOne ? together : separate) {
        const value = figure(id, year);
        if (value !== null) fills.set(id, { colour: scale(value), hatched: value > 0.5 });
      }
      map.setFills(fills);
      map.setRoutes([
        { points: [[139.8, 35.6], [-122.4, 37.8]], colour: hue(1, theme), width: 2.5 },
        { points: closed ? [[8.9, 44.4], [-5.6, 36], [-17, 10], [18, -35], [50, 0], [72.8, 19]] : [[8.9, 44.4], [32.5, 30], [43, 12.6], [72.8, 19]], colour: hue(0, theme), width: 2.5, dashed: closed },
      ]);
      map.setMarkers([{ id: "suez", place: [32.5, 30], label: "Suez", colour: hue(0, theme), crossed: closed }]);
      slider.show(lang);
      button.textContent = lang === "it" ? "I Sei come uno" : "The Six as one";
      button.setAttribute("aria-pressed", String(asOne));
      const value = shown === null ? null : figure(shown, year);
      const format = (share: number): string => formatShare(lang, share, { signed: true });
      page.setLegend(
        barLegend(lang, { title: lang === "it" ? "Variazione inventata" : "Invented change", scale, low: -0.4, high: 0.6, ticks: [0], format, marked: value }) +
          keyLegend("", [{ label: lang === "it" ? "Da leggere con cautela" : "Read with care", colour: scale(0.55), hatched: true }]),
      );
      if (shown === null) page.setCard(`<p class="card-hint">${lang === "it" ? "Scegli un paese" : "Choose a country"}</p>`);
      else {
        page.setCard(
          `<h2 class="card-name">${page.name(shown)}</h2><p class="card-value">${value === null ? "–" : format(value)}</p>`,
          [lang === "it" ? "Questo numero è inventato." : "This figure is invented."],
        );
      }
    },
  });
  page.controls.append(slider.element, button);
  page.setShapes(asOne ? together : separate);
});
