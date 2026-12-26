// What each province exports: provinces coloured by their biggest export, by
// what sets them apart from Italy, or by their share of one product.

import { hue, oneSided, type Theme } from "../website/shared/colour";
import { barLegend, keyLegend } from "../website/shared/legend";
import type { Fill, Lines } from "../website/shared/map";
import { Page, start } from "../website/shared/page";
import { loadTopology, shapesOf } from "../website/shared/shapes";
import { Slider } from "../website/shared/slider";
import { common, escapeHtml, formatNumber, formatShare, type Language } from "../website/shared/words";
import { about } from "./about";
import { apart, at, history, origins, ranked, sum, type Data, type Family, type Line } from "./data";
import districtsUrl from "./data/districts.topo.json?url";
import dataUrl from "./data/exports.json?url";
import provincesUrl from "./data/provinces.topo.json?url";
import { STORIES } from "./stories";
import "./style.css";
import { trend } from "./trend";
import { FAMILIES, INTRO, KINDS, TEXT, TITLE, say } from "./words";

/** "biggest", "apart", or the code of one product. */
export type Mode = string;

const ITALY: [[number, number], [number, number]] = [[6.6, 36.4], [18.6, 47.1]];
const DISTRICT_LINE: Record<Theme, string> = { light: "#16171a", dark: "#f4f2ec" };
const ORDER = Object.keys(FAMILIES) as Exclude<Family, "none">[];
/** Each family's place among the shared hues. Metals are the grey one. */
const HUE: Record<Exclude<Family, "none">, number> = { fashion: 0, vehicles: 1, food: 2, medicines: 3, machines: 4, other: 5, raw: 6, metals: 7 };
/** The strength of a colour never falls below this, or the hues are hard to tell apart. */
const PALEST = 0.2;
/** At or above this share of a province's exports a colour is at full strength. */
const FULL = 0.5;

const NOT_YET: Record<string, keyof typeof TEXT> = { "108": "note_108", "109": "note_109", "110": "note_110", "111": "note_111" };
/** Provinces whose figures ISTAT alters to protect single firms, from its lists for 2019 to 2026. */
const HIDDEN: Record<string, keyof typeof TEXT> = {
  "092": "note_hidden_metals",
  "111": "note_hidden_metals",
  "011": "note_hidden_metals",
  "074": "note_hidden_weapons",
  "021": "note_hidden_weapons",
  "049": "note_hidden_weapons",
  "045": "note_hidden_weapons",
  "003": "note_hidden_novara",
  "001": "note_hidden_receiver",
  "004": "note_hidden_receiver",
};
const HIDDEN_FROM = 2019;
/** The two product groups the hidden goods are counted in. */
const RECEIVERS = ["CH259", "CK281"];

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

start(async () => {
  const [topology, data] = await Promise.all([loadTopology(provincesUrl), load<Data>(dataUrl)]);
  const provinces = shapesOf(topology);
  const position = new Map(data.provinces.map((code, index) => [code, index]));
  if (provinces.length !== data.provinces.length || provinces.some(({ id }) => !position.has(id))) {
    throw new Error("The outlines and the figures have different provinces");
  }
  const productAt = new Map(data.products.map(([code], index) => [code, index]));
  const supplies = data.products.findIndex(([, family]) => family === "none");
  const gold = productAt.get("CH244");
  const years = data.years.map(({ year }) => year);
  let districtShapes: Lines["shapes"] | null = null; // loaded the first time they are shown

  const query = new URLSearchParams(window.location.search);
  let year = data.years.find((entry) => String(entry.year) === query.get("y")) ?? at(data.years, data.years.length - 1);
  const asked = query.get("p") ?? "";
  let mode: Mode = asked === "apart" || productAt.has(asked) ? asked : "biggest";
  let withDistricts = query.get("d") === "1";
  let story = STORIES.find(({ id }) => id === query.get("story")) ?? null;

  const showDistricts = async (): Promise<void> => {
    districtShapes ??= shapesOf(await loadTopology(districtsUrl));
    page.changed();
  };
  const setMode = (next: Mode): void => {
    mode = next;
    story = null;
    page.changed();
  };

  const slider = new Slider({
    steps: data.years,
    start: year,
    text: (step) => String(step.year),
    label: (lang) => say(lang, "year"),
    playEvery: 700,
    onChange: (step) => {
      year = step;
      story = null;
      page.changed();
    },
  });

  const views = document.createElement("div");
  views.className = "chips";
  const biggestButton = chip(views, () => setMode("biggest"));
  const apartButton = chip(views, () => setMode("apart"));
  const explained = document.createElement("p");
  const viewBox = document.createElement("div");
  viewBox.append(views, explained);

  const field = document.createElement("label");
  field.className = "field";
  const fieldName = document.createElement("span");
  const select = document.createElement("select");
  field.append(fieldName, select);
  select.addEventListener("change", () => setMode(select.value || "biggest"));

  const layers = document.createElement("div");
  layers.className = "chips";
  const districtButton = chip(layers, () => {
    withDistricts = !withDistricts;
    if (withDistricts) void showDistricts();
    page.changed();
  });

  // A list, not buttons: with nine stories the buttons pushed the text off the screen.
  const places = document.createElement("div");
  const storyField = document.createElement("label");
  storyField.className = "field";
  const heading = document.createElement("span");
  const storySelect = document.createElement("select");
  storyField.append(heading, storySelect);
  const text = document.createElement("p");
  text.setAttribute("aria-live", "polite");
  places.append(storyField, text);
  storySelect.addEventListener("change", () => {
    story = STORIES.find(({ id }) => id === storySelect.value) ?? null;
    if (story !== null) {
      year = at(data.years, years.indexOf(story.year));
      slider.set(year);
      mode = story.mode;
      page.choose(story.province);
    }
    page.changed();
  });

  let painted = ""; // what the map shows now, so that moving over it doesn't recolour it
  let lined = "";
  let listed = "";

  const productName = (lang: Language, product: number): string => at(data.products, product)[lang === "it" ? 3 : 2];
  const hueOf = (product: number): number => HUE[at(data.products, product)[1] as (typeof ORDER)[number]];
  const lineOf = (values: readonly number[]): Line | null => (mode === "apart" ? apart(data, values, year.italy) : (ranked(data, values)[0] ?? null));
  const colourOf = ({ product, share }: Line, theme: Theme): string => hue(hueOf(product), theme, PALEST + (1 - PALEST) * Math.min(1, share / FULL));
  const top = (shares: readonly (number | null)[]): number => Math.max(0.01, ...shares.map((share) => share ?? 0));

  const page: Page = new Page({
    title: TITLE,
    intro: INTRO,
    home: ITALY,
    about: (lang) => about(lang),
    settings: () => ({
      y: year.year === years[years.length - 1] ? "" : String(year.year),
      p: mode === "biggest" ? "" : mode,
      d: withDistricts ? "1" : "",
      story: story?.id ?? "",
    }),
    table: (lang) => ({
      file: `province-exports-${year.year}.csv`,
      rows: [
        ["province_code", "province", "product_code", "product", "thousand_euros"],
        ...provinces.flatMap(({ id, name }) =>
          at(year.provinces, position.get(id) ?? -1).flatMap((value, product) =>
            value > 0 ? [[id, name.it, at(data.products, product)[0].slice(2), productName(lang, product), value]] : [],
          ),
        ),
      ],
    }),
    render: ({ lang, theme, map }) => {
      const one = productAt.get(mode);
      const share = (value: number): string => formatShare(lang, value, { digits: value > 0 && value < 0.1 ? 1 : 0 });
      const parts = one === undefined ? [] : origins(year, one);
      const scale = oneSided([0, top(parts)], theme);

      const paint = [year.year, mode, theme].join();
      if (paint !== painted) {
        painted = paint;
        const fills = new Map<string, Fill>();
        for (const { id } of provinces) {
          const index = position.get(id) ?? -1;
          if (one !== undefined) {
            const part = at(parts, index);
            if (part !== null) fills.set(id, { colour: scale(part) });
          } else {
            const line = lineOf(at(year.provinces, index));
            if (line !== null) fills.set(id, { colour: colourOf(line, theme) });
          }
        }
        map.setFills(fills);
      }
      const lines = [withDistricts && districtShapes !== null, theme].join();
      if (lines !== lined) {
        lined = lines;
        map.setLines(withDistricts && districtShapes !== null ? [{ shapes: districtShapes, colour: DISTRICT_LINE[theme], width: 1.3 }] : []);
      }

      slider.show(lang);
      press(biggestButton, say(lang, "biggest"), mode === "biggest");
      press(apartButton, say(lang, "apart"), mode === "apart");
      explained.textContent = say(lang, one !== undefined ? "about_one" : mode === "apart" ? "about_apart" : "about_biggest");
      fieldName.textContent = say(lang, "one");
      if (listed !== lang) {
        listed = lang;
        storySelect.replaceChildren(new Option("–", ""), ...STORIES.map(({ id, label }) => new Option(label[lang], id)));
        const options = data.products
          .map(([code, family], index) => ({ code, family, name: productName(lang, index), size: at(at(data.years, data.years.length - 1).italy, index) }))
          // The tiny groups are in the figures but would only lengthen the list.
          .filter(({ family, size }) => family !== "none" && size >= 100_000);
        select.replaceChildren(
          new Option("–", ""),
          ...ORDER.map((family) => {
            const group = document.createElement("optgroup");
            group.label = FAMILIES[family][lang];
            const own = options.filter((option) => option.family === family).sort((a, b) => a.name.localeCompare(b.name, lang));
            group.append(...own.map(({ code, name }) => new Option(name, code)));
            return group;
          }),
        );
      }
      select.value = one === undefined ? "" : mode;
      press(districtButton, say(lang, "districts"), withDistricts);
      heading.textContent = say(lang, "stories");
      storySelect.value = story?.id ?? "";
      text.textContent = story?.text[lang] ?? "";
      text.hidden = story === null;

      const moved = RECEIVERS.includes(mode) && year.year >= HIDDEN_FROM ? [say(lang, "note_moved")] : [];
      const when = { year: String(year.year) };
      const shownAt = page.shown === null ? undefined : position.get(page.shown);
      const districtKey = withDistricts
        ? `<ul class="legend-key exports-lines"><li><i class="exports-line" style="width:14px;border-color:${DISTRICT_LINE[theme]}"></i>${say(lang, "key_district")}</li></ul>`
        : "";
      if (one !== undefined) {
        page.setLegend(
          barLegend(lang, {
            title: say(lang, "legend_one", { ...when, product: productName(lang, one) }),
            scale,
            low: 0,
            high: top(parts),
            format: share,
            marked: shownAt === undefined ? null : (parts[shownAt] ?? null),
            noData: parts.includes(null),
          }) + districtKey,
        );
      } else {
        page.setLegend(
          keyLegend(
            say(lang, mode === "apart" ? "legend_apart" : "legend_biggest", when),
            ORDER.map((family) => ({ label: FAMILIES[family][lang], colour: hue(HUE[family], theme) })),
          ) +
            (year.provinces.some((values) => values.length === 0)
              ? `<p class="legend-nodata exports-nodata">${say(lang, "key_nodata")}</p>`
              : "") +
            districtKey +
            `<p class="exports-foot">${say(lang, "strength")}</p>`,
        );
      }

      const row = (label: string, value: string, colour?: string): string =>
        `<div><dt>${colour === undefined ? "" : `<i class="exports-dot" style="background:${colour}"></i>`}${escapeHtml(label)}</dt><dd>${value}</dd></div>`;
      const money = (thousands: number): string =>
        thousands >= 1e6
          ? say(lang, "total", { ...when, value: formatNumber(lang, thousands / 1e6, { digits: 1 }) })
          : say(lang, "total_small", { ...when, value: formatNumber(lang, thousands / 1e3) });
      const productRows = (values: readonly number[]): string =>
        ranked(data, values)
          .slice(0, 5)
          .map(({ product, share: own }) => row(productName(lang, product), share(own), hue(hueOf(product), theme)))
          .join("");

      if (page.shown === null || shownAt === undefined) {
        let body = `<h3>${say(lang, "italy")} · ${money(one === undefined ? sum(year.italy) : at(year.italy, one))}</h3>`;
        if (one === undefined) body += `<dl class="card-rows">${productRows(year.italy)}</dl>`;
        else {
          const from = parts
            .map((part, index) => ({ part: part ?? 0, id: at(data.provinces, index) }))
            .sort((a, b) => b.part - a.part)
            .slice(0, 5);
          body += `<dl class="card-rows">${from.map(({ part, id }) => `<div><dt>${page.name(id)}</dt><dd>${share(part)}</dd></div>`).join("")}</dl>`;
        }
        page.setCard(`<p class="card-hint">${say(lang, "hint")}</p>${body}`, moved);
        return;
      }

      const code = page.shown;
      const values = at(year.provinces, shownAt);
      const title = `<h2 class="card-name">${page.name(code)}</h2>`;
      const here = data.districts.filter(({ provinces: within }) => within.includes(code));
      const districtList = !withDistricts
        ? ""
        : `<h3>${say(lang, "districts_here")}</h3>${
            here.length === 0
              ? `<p class="card-note">${say(lang, "no_districts")}</p>`
              : `<ul class="exports-districts">${here.map(({ name, kind }) => `<li>${escapeHtml(name)}: ${KINDS[kind]?.[lang] ?? ""}</li>`).join("")}</ul>`
          }`;
      const early = NOT_YET[code];
      if (values.length === 0) {
        page.setCard(`${title}<p class="card-note">${common(lang, "no_data")}, ${year.year}</p>${districtList}`, early === undefined ? [] : [say(lang, early)]);
        return;
      }

      const total = sum(values);
      const best = ranked(data, values);
      const special = apart(data, values, year.italy);
      const featured = one ?? (mode === "apart" ? special?.product : undefined) ?? best[0]?.product;
      const notes: string[] = [...moved];
      if (code === "092" && year.year < 2018) notes.push(say(lang, "note_092"));
      const hidden = HIDDEN[code];
      if (hidden !== undefined && year.year >= HIDDEN_FROM) notes.push(say(lang, hidden));
      const other = supplies < 0 ? 0 : at(values, supplies) / total;
      if (other >= 0.05) notes.push(say(lang, "note_supplies", { share: share(other) }));
      if (gold !== undefined && best.slice(0, 1).some(({ product }) => product === gold)) notes.push(say(lang, "note_gold"));

      const buyers = at(year.buyers, shownAt);
      const countries = new Intl.DisplayNames([lang], { type: "region" });
      // The browser gives the former Netherlands Antilles the name of Curaçao alone.
      const buyer = (country: string): string => (country === "AN" ? say(lang, "antilles") : (countries.of(country) ?? country));
      const buyerRows = Array.from({ length: buyers.length / 2 }, (_, k) =>
        row(buyer(at(data.countries, at(buyers, 2 * k))), share(at(buyers, 2 * k + 1) / total)),
      ).join("");
      const lead =
        one !== undefined
          ? `<p class="exports-apart"><strong>${say(lang, "one_line", { share: share(parts[shownAt] ?? 0) })}</strong></p>`
          : mode === "apart" && special !== null
            ? `<p class="exports-apart">${escapeHtml(
                say(lang, "apart_line", {
                  product: productName(lang, special.product),
                  own: share(special.share),
                  usual: share(at(year.italy, special.product) / sum(year.italy)),
                }),
              )}</p>`
            : "";
      const line =
        featured === undefined
          ? ""
          : `<h3>${escapeHtml(say(lang, "over_time", { product: productName(lang, featured) }))}</h3>${trend(
              years,
              history(data, shownAt, featured),
              year.year,
              hue(hueOf(featured), theme),
              lang,
            )}`;
      const first = best[0] === undefined ? null : at(data.products, best[0].product);
      const official =
        first === null
          ? ""
          : `<p class="exports-foot">${escapeHtml(
              say(lang, "official", { name: lang === "it" ? first[5] : first[4], code: `${first[0].slice(2, 4)}.${first[0].slice(4)}` }),
            )}</p>`;
      page.setCard(
        `${title}<p class="card-note">${money(total)}</p>${lead}${districtList}
        <h3>${say(lang, "products")}</h3><dl class="card-rows">${productRows(values)}</dl>${line}
        <h3>${say(lang, "buyers")}</h3><dl class="card-rows">${buyerRows}</dl>${official}`,
        notes,
      );
    },
  });
  page.controls.append(slider.element, viewBox, field, layers, places);
  page.setShapes(provinces);
  if (withDistricts) await showDistricts();
});

function chip(parent: HTMLElement, pressed: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.addEventListener("click", pressed);
  parent.append(button);
  return button;
}

function press(button: HTMLButtonElement, label: string, on: boolean): void {
  button.textContent = label;
  button.setAttribute("aria-pressed", String(on));
}
