// Italy redrawn by commuters: towns coloured by the area an algorithm puts them
// in, with the provinces drawn on top.

import { hue, type Theme } from "../../shared/colour";
import { keyLegend } from "../../shared/legend";
import type { Fill, Lines } from "../../shared/map";
import { Page, start } from "../../shared/page";
import { joined, loadTopology, shapesOf } from "../../shared/shapes";
import { Slider } from "../../shared/slider";
import { escapeHtml, formatNumber, formatShare } from "../../shared/words";
import { about } from "./about";
import { areaOf, at, destinations, hasMoved, provinceOf, type Data, type Step } from "./data";
import dataUrl from "./data/towns.json?url";
import outlinesUrl from "./data/towns.topo.json?url";
import { STORIES } from "./stories";
import "./style.css";
import { INTRO, TITLE, say } from "./words";

const START = 107;
const ITALY: [[number, number], [number, number]] = [[6.6, 36.4], [18.6, 47.1]];
const STRENGTH = 0.55;
const STAYED: Record<Theme, string> = { light: "#ddd7cb", dark: "#2a3038" };
const PROVINCE_LINE: Record<Theme, string> = { light: "#16171a", dark: "#f4f2ec" };
const ISTAT_LINE: Record<Theme, string> = { light: "#b0006d", dark: "#ff8fd0" };

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

start(async () => {
  const [topology, data] = await Promise.all([loadTopology(outlinesUrl), load<Data>(dataUrl)]);
  const towns = shapesOf(topology);
  const position = new Map(towns.map(({ id }, index) => [id, index]));
  if (towns.length !== data.commuters.length) throw new Error("The outlines and the figures have different towns");
  // Some towns share a name, so the list of places adds the province.
  const provinceName = new Map(data.provinces);
  const taken = new Map<string, number>();
  for (const { name } of towns) taken.set(name.it, (taken.get(name.it) ?? 0) + 1);
  for (const { id, name } of towns) {
    if ((taken.get(name.it) ?? 0) > 1) name.en = name.it = `${name.it} (${provinceName.get(provinceOf(id)) ?? ""})`;
  }
  const provinces = joined(topology, provinceOf);
  let istatAreas: Lines["shapes"] | null = null; // joined the first time they are shown
  const outlineOf = new Map<string, Lines["shapes"]>();

  const query = new URLSearchParams(window.location.search);
  let step = data.steps.find(({ count }) => String(count) === query.get("n")) ?? at(data.steps.filter(({ count }) => count === START), 0);
  const shown = { changes: query.get("new") === "1", provinces: query.get("prov") !== "0", istat: query.get("istat") === "1" };
  let story = STORIES.find(({ id }) => id === query.get("story")) ?? null;

  const slider = new Slider<Step>({
    steps: data.steps,
    start: step,
    text: ({ count }, lang) => formatNumber(lang, count),
    label: (lang) => say(lang, "areas"),
    onChange: (chosen) => {
      step = chosen;
      story = null;
      page.changed();
    },
  });
  const summary = document.createElement("div");
  const chips = document.createElement("div");
  chips.className = "chips";
  const switches = (["changes", "provinces", "istat"] as const).map((key) => {
    const button = chip(chips, () => {
      shown[key] = !shown[key];
      page.changed();
    });
    return { key, button };
  });
  const places = document.createElement("div");
  const heading = document.createElement("h2");
  const list = document.createElement("div");
  list.className = "chips";
  const text = document.createElement("p");
  text.setAttribute("aria-live", "polite");
  places.append(heading, list, text);
  const storyButtons = STORIES.map((entry) => ({
    entry,
    button: chip(list, () => {
      story = story === entry ? null : entry;
      if (story !== null) {
        step = at(data.steps.filter(({ count }) => count === START), 0);
        slider.set(step);
        shown.provinces = true;
        page.map.flyToBox(entry.box);
        page.choose(entry.town);
      }
      page.changed();
    }),
  }));

  let painted = ""; // what the fills show now, so that moving over the map doesn't recolour it
  let lined = "";

  const page: Page = new Page({
    title: TITLE,
    intro: INTRO,
    home: ITALY,
    about: (lang) => about(lang, data),
    settings: () => ({
      n: step.count === START ? "" : String(step.count),
      new: shown.changes ? "1" : "",
      prov: shown.provinces ? "" : "0",
      istat: shown.istat ? "1" : "",
      story: story?.id ?? "",
    }),
    table: () => ({
      file: `commuter-areas-${step.count}.csv`,
      rows: [
        ["town_code", "town", "province", "area", "area_main_town", "other_province", "uncertain"],
        ...towns.map(({ id, name }, town) => [
          id,
          name.it,
          provinceName.get(provinceOf(id)) ?? "",
          at(step.area, town) + 1,
          at(towns, at(step.main, at(step.area, town))).name.it,
          hasMoved(data, step, id, town) ? 1 : 0,
          step.uncertain.includes(town) ? 1 : 0,
        ]),
      ],
    }),
    render: ({ lang, theme, map }) => {
      const share = (value: number, digits = 0): string => formatShare(lang, value, { digits });
      const uncertain = new Set(step.uncertain);
      const colour = (town: number): string => hue(at(step.colour, at(step.area, town)), theme, STRENGTH);

      const paint = [step.count, shown.changes, theme].join();
      if (paint !== painted) {
        painted = paint;
        const fills = new Map<string, Fill>();
        towns.forEach(({ id }, town) => {
          const plain = shown.changes && !hasMoved(data, step, id, town);
          fills.set(id, plain ? { colour: STAYED[theme] } : { colour: colour(town), hatched: uncertain.has(town) });
        });
        map.setFills(fills);
      }

      const chosen = page.chosen === null ? undefined : position.get(page.chosen);
      const lineKey = [shown.provinces, shown.istat, theme, step.count, chosen].join();
      if (lineKey !== lined) {
        lined = lineKey;
        const lines: Lines[] = [];
        if (shown.provinces) lines.push({ shapes: provinces, colour: PROVINCE_LINE[theme], width: 0.9 });
        if (shown.istat) {
          istatAreas ??= joined(topology, (code) => String(at(data.istat, position.get(code) ?? -1)));
          lines.push({ shapes: istatAreas, colour: ISTAT_LINE[theme], width: 1 });
        }
        if (chosen !== undefined) {
          const area = at(step.area, chosen);
          const key = `${step.count}/${area}`;
          const outline =
            outlineOf.get(key) ?? joined(topology, (code) => (at(step.area, position.get(code) ?? -1) === area ? "area" : null)).filter(({ id }) => id === "area");
          outlineOf.set(key, outline);
          lines.push({ shapes: outline, colour: PROVINCE_LINE[theme], width: 2.4 });
        }
        map.setLines(lines);
      }

      slider.show(lang);
      summary.innerHTML = `<p><strong>${share(step.inside)}</strong> ${say(lang, "stay_areas")}. ${say(lang, "stay_provinces")}: ${share(data.allProvincesInside)}.${
        shown.istat ? ` ${say(lang, "stay_istat")}: ${share(data.allIstatInside)}.` : ""
      }</p>`;
      for (const { key, button } of switches) {
        button.textContent = say(lang, key);
        button.setAttribute("aria-pressed", String(shown[key]));
      }
      heading.textContent = say(lang, "stories");
      for (const { entry, button } of storyButtons) {
        button.textContent = entry.label[lang];
        button.setAttribute("aria-pressed", String(entry === story));
      }
      text.textContent = story?.text[lang] ?? "";
      text.hidden = story === null;

      page.setLegend(
        keyLegend(say(lang, shown.changes ? "legend_changes" : "legend_areas"), [
          { label: say(lang, shown.changes ? "key_moved" : "key_area"), colour: hue(1, theme, STRENGTH) },
          ...(shown.changes ? [{ label: say(lang, "key_stayed"), colour: STAYED[theme] }] : []),
          { label: say(lang, "key_uncertain"), colour: hue(1, theme, STRENGTH), hatched: true },
        ]) +
          `<ul class="legend-key commuters-lines">${[
            ...(shown.provinces ? [[PROVINCE_LINE[theme], say(lang, "key_province")]] : []),
            ...(shown.istat ? [[ISTAT_LINE[theme], say(lang, "key_istat")]] : []),
          ]
            .map(([ink, label]) => `<li><i style="background:${ink}"></i>${label}</li>`)
            .join("")}</ul>`,
      );

      const row = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
      const town = page.shown === null ? undefined : position.get(page.shown);
      if (town === undefined || page.shown === null) {
        page.setCard(
          `<p class="card-hint">${say(lang, "hint")}</p><dl class="card-rows commuters-summary">${
            row(say(lang, "moved_towns"), share(at(step.moved, 0))) +
            row(say(lang, "moved_people"), share(at(step.moved, 1)))
          }</dl>`,
          step.count === START ? [] : [say(lang, "note_size")],
        );
        return;
      }
      const area = areaOf(data, step, town);
      const own = provinceName.get(provinceOf(page.shown)) ?? "";
      const other = provinceName.get(area.province) ?? "";
      const name = (index: number): string => escapeHtml(at(towns, index).name[lang]);
      const work = destinations(data, town);
      const rest = 1 - work.reduce((sum, place) => sum + place.share, 0);
      const notes: string[] = [];
      if (hasMoved(data, step, page.shown, town)) notes.push(say(lang, "note_moved", { province: own, other }));
      if (uncertain.has(town)) notes.push(say(lang, "note_uncertain"));
      page.setCard(
        `<h2 class="card-name">${page.name(page.shown)}</h2><p class="card-note">${escapeHtml(own)} · ${formatNumber(lang, at(data.commuters, town))} ${say(lang, "commuters").toLowerCase()}</p>
        <h3>${say(lang, "works")}</h3>
        <dl class="card-rows">${work.map((place) => row(place.town === town ? say(lang, "same_town") : name(place.town), share(place.share))).join("")}${
          rest > 0.005 ? row(say(lang, "elsewhere"), share(rest)) : ""
        }</dl>
        <h3><i class="card-swatch commuters-swatch" style="background:${colour(town)}"></i>${say(lang, "area")}</h3>
        <dl class="card-rows">${
          row(say(lang, "main_town"), name(area.main)) +
          row(say(lang, "towns"), formatNumber(lang, area.towns)) +
          row(say(lang, "commuters"), formatNumber(lang, area.commuters)) +
          row(say(lang, "inside"), share(area.inside)) +
          row(say(lang, "main_province"), escapeHtml(other)) +
          (shown.istat ? row(say(lang, "istat_area"), escapeHtml(at(data.istatNames, at(data.istat, town)))) : "")
        }</dl>`,
        notes,
      );
    },
  });
  page.controls.append(slider.element, summary, chips, places);
  page.setShapes(towns);
});

function chip(parent: HTMLElement, press: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.addEventListener("click", press);
  parent.append(button);
  return button;
}
