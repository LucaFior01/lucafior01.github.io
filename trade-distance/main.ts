// Who trades more than expected: one country at a time, every partner coloured
// by actual trade over the trade that size and distance predict.

import worldUrl from "../website/boundaries/world.topo.json?url";
import { twoSided, type Theme } from "../website/shared/colour";
import { barLegend, keyLegend } from "../website/shared/legend";
import type { Fill } from "../website/shared/map";
import { Page, start } from "../website/shared/page";
import { joined, loadTopology, shapesOf } from "../website/shared/shapes";
import { Slider } from "../website/shared/slider";
import { escapeHtml, type Language, type Words } from "../website/shared/words";
import { about } from "./about";
import { chart } from "./chart";
import modelUrl from "./data/model.json?url";
import tradeUrl from "./data/trade.bin?url";
import { formatMoney, formatRatio } from "./format";
import { notesFor } from "./notes";
import { STORIES, type Story } from "./stories";
import "./trade.css";
import { isSmall, loadTrade, ratioOf, type Flow, type Goods } from "./trade";

/** The colours run from a tenth of expected trade to ten times as much. */
const REACH = 1; // powers of ten
const THIRD = Math.log10(3);
const SMALL_COLOUR: Record<Theme, string> = { light: "#d2d6d8", dark: "#27333f" };
const OWN_COLOUR: Record<Theme, string> = { light: "#16171a", dark: "#ffffff" };
const LISTED = 5;

/** UN trade statistics count these with a larger neighbour. */
const COUNTED_WITH: Record<string, string> = { PRI: "USA", VIR: "USA", LIE: "CHE", MCO: "FRA" };

const WORDS = {
  country: { en: "Country", it: "Paese" },
  year: { en: "Year", it: "Anno" },
  fuel: { en: "Without oil and gas", it: "Senza petrolio e gas" },
  stories: { en: "Stories", it: "Storie" },
  legend: { en: "Actual trade over expected", it: "Commercio reale su quello atteso" },
  less: { en: "Less", it: "Meno" },
  more: { en: "More", it: "Più" },
  small: { en: "Too small to judge", it: "Troppo piccolo per dirlo" },
  hint: { en: "Press a partner for the reason.", it: "Premi un partner per i dettagli." },
  above: { en: "Furthest above expected", it: "Più sopra l'atteso" },
  below: { en: "Furthest below expected", it: "Più sotto l'atteso" },
  of_expected: { en: "of expected trade", it: "del commercio atteso" },
  actual: { en: "Actual", it: "Reale" },
  expected: { en: "Expected", it: "Atteso" },
  both: { en: "Both ways", it: "In totale" },
  swap: { en: "See the map from {name}", it: "Vedi la mappa da qui: {name}" },
  no_figure: { en: "No figure", it: "Nessun dato" },
  chart: { en: "Trade between the two, by year", it: "Commercio tra i due, per anno" },
} satisfies Record<string, Words>;

start(async () => {
  const [world, trade] = await Promise.all([loadTopology(worldUrl), loadTrade(modelUrl, tradeUrl)]);
  const names = Object.fromEntries(shapesOf(world).map(({ id, name }) => [id, name]));
  names["TWN"] = { en: "Taiwan*", it: "Taiwan*" };
  const whole = new Set(Object.values(COUNTED_WITH));
  const shapes = joined(world, (code) => COUNTED_WITH[code] ?? (whole.has(code) || code === "TWN" ? code : null), names);

  const query = new URLSearchParams(window.location.search);
  const last = trade.years.at(-1) as number;
  let story: Story | null = STORIES.find(({ id }) => id === query.get("s")) ?? null;
  let country = trade.countries.find((code) => code === query.get("from")) ?? story?.country ?? "RUS";
  let year = trade.years.find((step) => String(step) === query.get("y")) ?? last;
  let goods: Goods = query.get("fuel") === "0" ? "no_fuel" : "all";

  const slider = new Slider({
    steps: trade.years,
    start: year,
    text: String,
    label: (lang) => WORDS.year[lang],
    playEvery: 700,
    onChange: (step) => {
      year = step;
      page.changed();
    },
  });

  const field = document.createElement("label");
  field.className = "field";
  const fieldName = document.createElement("span");
  const select = document.createElement("select");
  field.append(fieldName, select);
  select.addEventListener("change", () => showCountry(select.value));

  const fuel = document.createElement("button");
  fuel.type = "button";
  fuel.className = "chip";
  fuel.addEventListener("click", () => {
    goods = goods === "all" ? "no_fuel" : "all";
    page.changed();
  });

  const told = document.createElement("section");
  told.className = "trade-story";
  told.addEventListener("click", (event) => {
    const id = (event.target as HTMLElement).closest<HTMLElement>("[data-story]")?.dataset["story"];
    const next = STORIES.find((one) => one.id === id);
    if (next === undefined) return;
    if (next === story) {
      story = null;
      page.changed();
      return;
    }
    story = next;
    ({ country, year, goods } = next);
    slider.set(year);
    page.map.goHome();
    page.choose(next.partner);
  });

  /** Look at the map from another country. A story is about its own country, so it ends. */
  function showCountry(code: string): void {
    country = code;
    if (story?.country !== code) story = null;
    page.choose(null);
  }

  const page: Page = new Page({
    title: { en: "Who trades more than expected", it: "Chi commercia più del previsto" },
    intro: {
      en: "Countries trade most with partners that are big and near. Take that away, and politics, pipelines and old ties show.",
      it: "I paesi commerciano soprattutto con chi è grande e vicino. Tolto questo, si vedono politica, gasdotti e vecchi legami.",
    },
    home: { lon: 11, lat: 15, zoom: 1 },
    about,
    settings: () => ({ from: country, y: String(year), fuel: goods === "all" ? "" : "0", s: story?.id ?? "" }),
    table: (lang) => ({
      file: `trade-${country}-${year}${goods === "all" ? "" : "-without-fuel"}.csv`,
      rows: [
        ["code", "country", "actual_exports_bn_usd", "expected_exports", "actual_imports", "expected_imports", "actual_over_expected"],
        ...trade.countries.flatMap((code) => {
          const pair = trade.pair(country, code, year, goods);
          if (pair === null) return [];
          const { exports, imports, total } = pair;
          const figures = [exports.actual, exports.expected, imports.actual, imports.expected, ratioOf(total)];
          return [[code, names[code]?.[lang] ?? code, ...figures.map((value) => Number(value.toPrecision(4)))]];
        }),
      ],
    }),
    render: ({ lang, theme, map }) => {
      // The country itself is not its own partner.
      if (page.chosen === country) page.choose(null);
      const partner = page.shown === country ? page.chosen : page.shown;
      const scale = twoSided([-REACH, 0, REACH], theme);
      const colourOf = (flow: Flow): string => (isSmall(flow) ? SMALL_COLOUR[theme] : scale(Math.log10(ratioOf(flow))));

      const fills = new Map<string, Fill>([[country, { colour: OWN_COLOUR[theme] }]]);
      const partners: { code: string; total: Flow }[] = [];
      for (const code of trade.countries) {
        const total = trade.pair(country, code, year, goods)?.total;
        if (total === undefined) continue;
        fills.set(code, { colour: colourOf(total) });
        partners.push({ code, total });
      }
      map.setFills(fills);

      showControls(lang);
      const shown = partner === null ? null : trade.pair(country, partner, year, goods);
      page.setLegend(
        barLegend(lang, {
          title: WORDS.legend[lang],
          scale,
          low: -REACH,
          high: REACH,
          ticks: [-THIRD, 0, THIRD],
          format: (power) => (power === 0 ? "1" : formatRatio(lang, 10 ** power)),
          words: [WORDS.less[lang], WORDS.more[lang]],
          marked: shown === null || isSmall(shown.total) ? null : Math.log10(Math.max(ratioOf(shown.total), 1e-9)),
        }) +
          keyLegend("", [
            { label: names[country]?.[lang] ?? country, colour: OWN_COLOUR[theme] },
            { label: WORDS.small[lang], colour: SMALL_COLOUR[theme] },
          ]),
      );
      const notes = notesFor(trade, { country, partner, year, goods, name: (code) => page.name(code) }).map((words) => words[lang]);
      page.setCard(partner === null ? overview(lang, partners) : detail(lang, partner, colourOf), notes);
    },
  });

  function showControls(lang: Language): void {
    slider.show(lang);
    fieldName.textContent = WORDS.country[lang];
    if (select.dataset["lang"] !== lang) {
      select.dataset["lang"] = lang;
      const options = trade.countries.map((code): [string, string] => [code, names[code]?.[lang] ?? code]);
      select.replaceChildren(...options.sort(([, a], [, b]) => a.localeCompare(b, lang)).map(([code, name]) => new Option(name, code)));
    }
    select.value = country;
    fuel.textContent = WORDS.fuel[lang];
    fuel.setAttribute("aria-pressed", String(goods === "no_fuel"));
    const chips = STORIES.map(
      ({ id, title }) => `<button type="button" class="chip" data-story="${id}" aria-pressed="${id === story?.id}">${escapeHtml(title[lang])}</button>`,
    );
    const text = story?.text(lang, (when, which = "all", partner = story?.partner ?? "") => {
      const total = trade.pair(story?.country ?? "", partner, when, which)?.total;
      return total === undefined ? "–" : `<strong>${formatRatio(lang, ratioOf(total))}</strong>`;
    });
    told.innerHTML = `<h2>${WORDS.stories[lang]}</h2><div class="chips">${chips.join("")}</div>${text === undefined ? "" : `<p>${text}</p>`}`;
  }

  /** No partner chosen: the partners furthest from expected, in dollars. */
  function overview(lang: Language, partners: readonly { code: string; total: Flow }[]): string {
    const gap = ({ total }: { total: Flow }): number => total.actual - total.expected;
    const sorted = partners.filter(({ total }) => !isSmall(total)).sort((a, b) => gap(b) - gap(a));
    const list = (rows: typeof sorted): string =>
      `<ul class="trade-list">${rows
        .map(
          ({ code, total }) =>
            `<li><button type="button" data-partner="${code}"><span>${page.name(code)}</span><b>${formatRatio(lang, ratioOf(total))} <small>${gap({ total }) > 0 ? "+" : "−"}${formatMoney(lang, Math.abs(gap({ total })))}</small></b></button></li>`,
        )
        .join("")}</ul>`;
    const above = sorted.filter((one) => gap(one) > 0).slice(0, LISTED);
    const below = sorted.filter((one) => gap(one) < 0).slice(-LISTED).reverse();
    const lists = trade.has(country, year)
      ? `<h3>${WORDS.above[lang]}</h3>${list(above)}<h3>${WORDS.below[lang]}</h3>${list(below)}`
      : `<p class="card-money">${WORDS.no_figure[lang]}</p>`;
    return `<h2 class="card-name">${page.name(country)}, ${year}</h2><p class="card-money">${WORDS.hint[lang]}</p>${lists}`;
  }

  /** One partner: the ratio, the dollars each way, and the years. */
  function detail(lang: Language, partner: string, colourOf: (flow: Flow) => string): string {
    const pair = trade.pair(country, partner, year, goods);
    const [here, there] = [page.name(country), page.name(partner)];
    const row = (label: string, { actual, expected }: Flow): string =>
      `<tr><td>${label}</td><td>${formatMoney(lang, actual)}</td><td>${formatMoney(lang, expected)}</td></tr>`;
    const colour = pair === null || isSmall(pair.total) ? "var(--ink)" : colourOf(pair.total);
    const value =
      pair === null
        ? `<p class="card-value">${WORDS.no_figure[lang]}</p>`
        : `<p class="card-value"><i class="card-swatch" style="background:${colour}"></i>${formatRatio(lang, ratioOf(pair.total))}</p>
           <p class="card-money">${isSmall(pair.total) ? WORDS.small[lang] : WORDS.of_expected[lang]}, ${year}</p>
           <table class="trade-table"><thead><tr><th></th><th scope="col">${WORDS.actual[lang]}</th><th scope="col">${WORDS.expected[lang]}</th></tr></thead><tbody>
           ${row(`${here} → ${there}`, pair.exports)}${row(`${there} → ${here}`, pair.imports)}${row(WORDS.both[lang], pair.total)}</tbody></table>`;
    const lines = chart({
      years: trade.years,
      flows: trade.years.map((when) => trade.pair(country, partner, when, goods)?.total ?? null),
      year,
      colour: "var(--ink)",
      top: (highest) => formatMoney(lang, highest),
      words: { actual: WORDS.actual[lang], expected: WORDS.expected[lang], label: WORDS.chart[lang] },
    });
    const swap = trade.countries.includes(partner)
      ? `<button type="button" class="trade-switch" data-country="${partner}">${WORDS.swap[lang].replace("{name}", there)}</button>`
      : "";
    return `<h2 class="card-name">${here} – ${there}</h2>${value}${lines}${swap}`;
  }

  // Buttons inside the card, which is rewritten at every change.
  document.getElementById("app")?.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>("[data-partner], [data-country]");
    if (button === null) return;
    const { partner, country: next } = button.dataset;
    if (partner !== undefined) page.choose(partner);
    if (next !== undefined) showCountry(next);
  });

  page.controls.append(field, slider.element, fuel, told);
  page.setShapes(shapes);
  if (story !== null && page.chosen === null && !query.has("from")) page.choose(story.partner);
});
