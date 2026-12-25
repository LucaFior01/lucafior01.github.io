// North and South since 1871: GDP per person of Italy's regions against the
// Italian average, year by year.

import outlinesUrl from "../../boundaries/italy-regions-2026.topo.json?url";
import { twoSided } from "../../shared/colour";
import { barLegend, keyLegend } from "../../shared/legend";
import type { Fill } from "../../shared/map";
import { Page, start } from "../../shared/page";
import { loadTopology, shapesOf } from "../../shared/shapes";
import { Slider } from "../../shared/slider";
import { escapeHtml, formatNumber } from "../../shared/words";
import { about } from "./about";
import { areaColour, chart } from "./chart";
import { AREAS, baseOf, fillIn, isDisputed, isThin, joinedLater, rankOf, shownValue, sourceOf, stepsOf, valueOf, type Data, type Mode, type Source } from "./data";
import eurostatUrl from "./data/eurostat.json?url";
import { STORIES } from "./stories";
import "./style.css";
import { AREA_NAMES, INTRO, REGION_NAMES, TITLE, say } from "./words";

// Felice's table is kept out of the repository until it may be published, so it may be missing.
const [historyUrl] = Object.values(import.meta.glob<string>("./data/history.json", { query: "?url", import: "default", eager: true }));

const ITALY: [[number, number], [number, number]] = [[6.6, 36.4], [18.6, 47.1]];
const LEVEL: [number, number, number] = [45, 100, 165];
const MOST = 60; // points of change at the ends of the scale

async function load(url: string): Promise<Source> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as Source;
}

start(async () => {
  if (historyUrl === undefined) throw new Error("data/history.json is missing: see README.md");
  const [topology, history, eurostat] = await Promise.all([loadTopology(outlinesUrl), load(historyUrl), load(eurostatUrl)]);
  const data: Data = { history, eurostat };
  const regions = shapesOf(topology).map((shape) => ({ ...shape, name: REGION_NAMES[shape.id] ?? shape.name }));
  const steps = stepsOf(data);
  const first = history.years[0] ?? 1871;

  const query = new URLSearchParams(window.location.search);
  let year = steps.find((step) => String(step) === query.get("y")) ?? first;
  let base = history.years.find((step) => String(step) === query.get("from")) ?? first;
  let mode: Mode = query.get("show") === "change" ? "change" : "level";
  let story = STORIES.find(({ id }) => id === query.get("story")) ?? null;

  const slider = new Slider<number>({
    steps,
    start: year,
    text: String,
    label: (lang) => say(lang, "year"),
    playEvery: 1100,
    onChange: (step) => {
      year = step;
      story = null;
      page.changed();
    },
  });
  const drawing = document.createElement("div");
  const modes = document.createElement("div");
  modes.className = "ns-mode";
  const modeButtons = (["level", "change"] as const).map((key) => ({
    key,
    button: chip(modes, () => {
      mode = key;
      story = null;
      page.changed();
    }),
  }));
  const from = document.createElement("select");
  from.append(...history.years.map((step) => new Option(String(step), String(step))));
  from.addEventListener("change", () => {
    base = Number(from.value);
    mode = "change";
    story = null;
    page.changed();
  });
  modes.append(from);
  const moments = document.createElement("div");
  const heading = document.createElement("h2");
  const list = document.createElement("div");
  list.className = "chips";
  const text = document.createElement("p");
  text.setAttribute("aria-live", "polite");
  moments.append(heading, list, text);
  const storyButtons = STORIES.map((entry) => ({
    entry,
    button: chip(list, () => {
      story = story === entry ? null : entry;
      if (story !== null) {
        ({ year, mode, base } = entry);
        slider.set(year);
        page.map.goHome();
        page.choose(entry.region);
      }
      page.changed();
    }),
  }));

  const page: Page = new Page({
    title: TITLE,
    intro: INTRO,
    home: ITALY,
    about: (lang) => about(lang, data),
    settings: () => ({
      y: year === first ? "" : String(year),
      show: mode === "change" ? mode : "",
      from: mode === "change" && base !== first ? String(base) : "",
      story: story?.id ?? "",
    }),
    table: () => ({
      file: "north-south.csv",
      rows: [
        ["region_code", "region", "year", "gdp_per_person_italy_100", "source"],
        ...regions.flatMap(({ id, name }) => [
          ...history.years.map((step) => [id, name.it, step, valueOf(history, id, step), "Felice 2017"]),
          ...eurostat.years.map((step) => [id, name.it, step, valueOf(eurostat, id, step), "Eurostat"]),
        ]),
      ],
    }),
    render: ({ lang, theme, map }) => {
      const source = sourceOf(data, year);
      const counted = baseOf(data, year, base);
      const whole = (value: number): string => formatNumber(lang, value);
      const points = (value: number): string => formatNumber(lang, value, { signed: true });
      const scale = mode === "level" ? twoSided(LEVEL, theme) : twoSided([-MOST, 0, MOST], theme);
      const value = (place: string): number => shownValue(data, place, year, mode, base);

      const fills = new Map<string, Fill>();
      for (const { id } of regions) fills.set(id, { colour: scale(value(id)), hatched: joinedLater(id, year) });
      map.setFills(fills);

      const region = page.shown;
      const last = Math.max(...eurostat.years);
      const spoken = AREAS.map((area) =>
        say(lang, "chart", { area: AREA_NAMES[area][lang], from: valueOf(history, area, first), first, to: whole(valueOf(eurostat, area, last)), last }),
      ).join(". ");
      const keyRow = (colour: string, name: string, place: string): string =>
        `<li><i style="background:${colour}"></i>${name}<b>${whole(valueOf(source, place, year))}</b></li>`;
      drawing.innerHTML =
        chart(data, year, region, theme, escapeHtml(spoken)) +
        `<ul class="ns-key">${AREAS.map((area) => keyRow(areaColour(area, theme), AREA_NAMES[area][lang], area)).join("")}${
          region === null ? "" : keyRow("var(--ink)", page.name(region), region)
        }</ul><p class="ns-small">${say(lang, "chart_note")}</p>`;

      slider.show(lang);
      for (const { key, button } of modeButtons) {
        button.textContent = say(lang, key);
        button.setAttribute("aria-pressed", String(key === mode));
      }
      from.value = String(base);
      from.setAttribute("aria-label", say(lang, "base"));
      heading.textContent = say(lang, "stories");
      for (const { entry, button } of storyButtons) {
        button.textContent = entry.label[lang];
        button.setAttribute("aria-pressed", String(entry === story));
      }
      text.textContent = story === null ? "" : fillIn(story.text[lang], history);
      text.hidden = story === null;

      const marked = region === null ? null : value(region);
      const late = joinedLater("04", year) ? keyLegend("", [{ label: say(lang, "key_late"), colour: "var(--map-nodata)", hatched: true }]) : "";
      page.setLegend(
        (mode === "level"
          ? barLegend(lang, {
              title: say(lang, "legend_level", { year }),
              scale,
              low: LEVEL[0],
              high: LEVEL[2],
              ticks: [100],
              format: whole,
              words: [say(lang, "poorer"), say(lang, "richer")],
              marked,
              noData: false,
            })
          : barLegend(lang, {
              title: say(lang, "legend_change", { base: counted, year }),
              scale,
              low: -MOST,
              high: MOST,
              ticks: [0],
              // A few regions go beyond the ends.
              format: (end) => (end === MOST ? `≥ ${points(end)}` : points(end)),
              words: [say(lang, "lost"), say(lang, "gained")],
              marked,
              noData: false,
            })) + late,
      );

      const row = (label: string, figure: string): string => `<div><dt>${label}</dt><dd>${figure}</dd></div>`;
      const notes: string[] = [];
      if (region !== null && joinedLater(region, year)) notes.push(say(lang, "note_late"));
      if (isDisputed(year)) notes.push(say(lang, "note_disputed"));
      if (isThin(year)) notes.push(say(lang, "note_thin"));
      if (source === eurostat) notes.push(say(lang, "note_eurostat"));
      if (source === eurostat && mode === "change" && base !== counted) notes.push(say(lang, "note_base", { base: counted }));

      if (region === null) {
        const order = regions.map(({ id }) => id).sort((a, b) => value(b) - value(a));
        const figure = (id: string): string => `${page.name(id)}, ${mode === "level" ? whole(value(id)) : points(value(id))}`;
        page.setCard(
          `<p class="card-hint">${say(lang, "hint")}</p><dl class="card-rows">${row(say(lang, mode === "level" ? "highest" : "gained_most"), figure(order[0] ?? ""))}${row(say(lang, mode === "level" ? "lowest" : "lost_most"), figure(order.at(-1) ?? ""))}</dl>`,
          notes,
        );
        return;
      }
      const now = valueOf(source, region, year);
      const starts = source === eurostat ? [counted] : history.years.filter((step) => [1871, 1951].includes(step) && step < year);
      page.setCard(
        `<h2 class="card-name">${page.name(region)}</h2>
        <p class="card-value">${mode === "level" ? whole(now) : points(value(region))}</p>
        <p class="card-note">${year} · ${mode === "level" ? say(lang, "italy_100") : say(lang, "points", { year: counted })}</p>
        <dl class="card-rows">${
          (mode === "change" ? row(say(lang, "italy_100"), whole(now)) : "") +
          row(say(lang, "rank"), String(rankOf(source, region, year))) +
          starts.filter((step) => mode === "level" || step !== counted).map((step) => row(say(lang, "since", { year: step }), points(now - valueOf(source, region, step)))).join("")
        }</dl>`,
        notes,
      );
    },
  });
  page.controls.append(slider.element, drawing, modes, moments);
  page.setShapes(regions);
});

function chip(parent: HTMLElement, press: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.addEventListener("click", press);
  parent.append(button);
  return button;
}
