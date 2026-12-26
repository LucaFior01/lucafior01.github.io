// The page: goods, year and story controls around the shared map.

import worldUrl from "../website/boundaries/world.topo.json?url";
import { hue, oneSided, type Theme } from "../website/shared/colour";
import { keyLegend } from "../website/shared/legend";
import type { Fill, Route } from "../website/shared/map";
import { Page, start } from "../website/shared/page";
import type { Point } from "../website/shared/projection";
import { loadTopology, shapesOf } from "../website/shared/shapes";
import { Slider } from "../website/shared/slider";
import { escapeHtml, formatNumber, formatShare, type Language, type Words } from "../website/shared/words";
import { about } from "./about";
import { chart } from "./chart";
import arrivalsUrl from "./data/arrivals.json?url";
import monthlyUrl from "./data/monthly.json?url";
import tradeUrl from "./data/trade.json?url";
import { BEFORE, CHINA, Detour, RUSSIA, monthly, type Arrivals, type Data, type Monthly, type Signal } from "./detour";
import { STORIES, arrived, type Facts, type Story } from "./stories";
import "./style.css";
import { ALL_ABOUT, GOODS, GROUPS, UI, money, monthName, say } from "./words";

const START_YEAR = 2023;
/** Where the lines on the map start and end. */
const MOSCOW: Point = [37.6, 55.7];
const SELLER_PLACES: Record<string, Point> = {
  EUU: [10, 50.5],
  USA: [-98, 39],
  JPN: [138, 36],
  KOR: [128, 36.5],
  TWN: [121, 23.8],
  GBR: [-1.5, 52.5],
  CHE: [8.2, 46.8],
};
/** From western Europe to Japan, where the story happens. The rest of the world is a zoom away. */
const HOME: [Point, Point] = [[-12, 2], [146, 70]];
/** A lookup in the UN's figures needs a calm year to compare with. */
const USUAL_YEAR = 2021;

function colourOf(signal: Signal, theme: Theme): Fill | null {
  const strength = oneSided([0, 1], theme, "orange");
  switch (signal) {
    case "both":
      return { colour: strength(0.95) };
    case "large":
      return { colour: strength(0.5) };
    case "sales":
      return { colour: strength(0.14) };
    case "none":
      return { colour: theme === "light" ? "#e4dfd5" : "#343a42" };
    case "china":
      return { colour: strength(0.5), hatched: true };
    case "sanctioning":
      return { colour: hue(1, theme, 0.18) };
    case "russia":
      return { colour: theme === "light" ? "#8f8a82" : "#77756f" };
    case "unseen":
      return null;
  }
}

function chip(text: string, press: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.textContent = text;
  button.addEventListener("click", press);
  return button;
}

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

start(async () => {
  const [world, data, exportsByMonth, arrivals] = await Promise.all([
    loadTopology(worldUrl),
    load<Data>(tradeUrl),
    load<Monthly>(monthlyUrl),
    load<Arrivals>(arrivalsUrl),
  ]);
  const shapes = shapesOf(world).map((shape) => (shape.id === "TWN" ? { ...shape, name: UI.taiwan } : shape));
  const middles = new Map(shapes.map(({ id, feature }) => [id, [Number(feature.properties?.["cx"]), Number(feature.properties?.["cy"])] satisfies Point]));

  const query = new URLSearchParams(window.location.search);
  let group: string | null = data.groups.find((id) => id === query.get("g")) ?? null;
  let year = data.years.find((step) => String(step) === query.get("y")) ?? START_YEAR;
  let story = STORIES.find(({ id }) => id === query.get("s")) ?? null;

  const detours = new Map<string | null, Detour>();
  function detour(of: string | null): Detour {
    const known = detours.get(of) ?? new Detour(data, of === null ? null : data.groups.indexOf(of));
    detours.set(of, known);
    return known;
  }
  const facts: Facts = { detour, monthly: exportsByMonth, arrivals };

  function tell(chosen: Story | null): void {
    story = chosen;
    if (chosen !== null) {
      group = chosen.group;
      year = chosen.year;
      slider.set(year);
      page.choose(chosen.chosen);
    }
    page.changed();
  }
  /** Choosing other goods leaves the story, whose text would no longer fit. */
  function setGroup(id: string | null): void {
    group = id;
    story = null;
    page.changed();
  }

  const storyLabel = document.createElement("label");
  storyLabel.className = "field";
  const storyCaption = document.createElement("span");
  const storySelect = document.createElement("select");
  storySelect.addEventListener("change", () => tell(STORIES.find(({ id }) => id === storySelect.value) ?? null));
  storyLabel.append(storyCaption, storySelect);
  const storyText = document.createElement("p");
  storyText.className = "detour-story";
  const stories = document.createElement("div");
  stories.append(storyLabel, storyText);

  const goodsTitle = document.createElement("h2");
  const choices: (string | null)[] = [null, ...data.groups];
  const goodsChips = choices.map((id) => chip("", () => setGroup(id)));
  const goodsRow = document.createElement("div");
  goodsRow.className = "chips";
  goodsRow.append(...goodsChips);
  const goodsAbout = document.createElement("p");
  const goods = document.createElement("div");
  goods.append(goodsTitle, goodsRow, goodsAbout);

  const yearText = (step: number, lang: Language): string => (step === data.provisional ? say(lang, "provisional", { year: step }) : String(step));
  const slider = new Slider({
    steps: data.years,
    start: year,
    text: yearText,
    label: (lang) => say(lang, "year"),
    playEvery: 1200,
    onChange: (step) => {
      year = step;
      page.changed();
    },
  });
  const summary = document.createElement("p");
  summary.className = "detour-summary";
  summary.setAttribute("aria-live", "polite");

  function showControls(lang: Language, now: Detour): void {
    storyCaption.textContent = say(lang, "stories");
    storySelect.replaceChildren(new Option("–", ""), ...STORIES.map(({ id, title }) => new Option(title[lang], id)));
    storySelect.value = story?.id ?? "";
    storyText.hidden = story === null;
    storyText.innerHTML = story?.text(lang, facts) ?? "";
    goodsTitle.textContent = say(lang, "goods");
    goodsChips.forEach((button, index) => {
      const id = choices[index] ?? null;
      button.textContent = id === null ? say(lang, "all_goods") : (GROUPS[id]?.name[lang] ?? id);
      button.setAttribute("aria-pressed", String(id === group));
    });
    goodsAbout.textContent = (group === null ? ALL_ABOUT : GROUPS[group]?.about)?.[lang] ?? "";
    slider.show(lang);
    summary.textContent = summaryText(lang, now);
  }

  function summaryText(lang: Language, now: Detour): string {
    const [direct, before, ceiling] = [now.direct(year), now.directBefore(), now.ceiling(year)].map((value) => money(lang, value));
    const china = formatShare(lang, now.shareOfRussia(CHINA, year));
    if (year <= Math.max(...BEFORE)) {
      return lang === "it"
        ? `Nel ${year}, prima delle sanzioni del 2022, i paesi che oggi sanzionano hanno venduto alla Russia ${direct} di queste merci.`
        : `In ${year}, before the 2022 sanctions, today's sanctioning countries sold Russia ${direct} of these goods.`;
    }
    return lang === "it"
      ? `Nel ${year} i paesi che sanzionano hanno venduto alla Russia ${direct}, contro ${before} all'anno prima. La quota della Cina è il ${china} delle vendite registrate. Attraverso altri paesi di cui abbiamo i dati possono essere passati al massimo ${ceiling}: è un tetto, non una stima.`
      : `In ${year} sanctioning countries sold Russia ${direct}, against ${before} a year before. China's share of recorded sales is ${china}. At most ${ceiling} could have come round through other countries we have figures for: a ceiling, not an estimate.`;
  }

  function legend(lang: Language, theme: Theme): string {
    const entry = (signal: Signal) => {
      const fill = colourOf(signal, theme);
      return { label: say(lang, signal as keyof typeof UI), colour: fill?.colour ?? "", hatched: fill?.hatched === true };
    };
    return (
      keyLegend(say(lang, "legend"), (["both", "large", "sales", "none", "china", "sanctioning", "russia"] as const).map(entry)) +
      `<p class="legend-nodata detour-unseen">${say(lang, "unseen")}</p>`
    );
  }

  /** The recorded flows of the chosen country. What is only possible is never drawn on the map. */
  function routes(now: Detour, place: string | null, theme: Theme): Route[] {
    const middle = place === null ? undefined : middles.get(place);
    if (place === null || middle === undefined || place === RUSSIA) return [];
    const toRussia: Route = { points: [middle, MOSCOW], colour: theme === "light" ? "#16181d" : "#ffffff", width: 2.5 };
    if ((now.sold(place, year) ?? 0) === 0) return [];
    if (now.isSanctioning(place)) return [toRussia];
    const sellers = now.sellers(place, year).map(({ seller }) => SELLER_PLACES[seller]).filter((from) => from !== undefined);
    return [...sellers.slice(0, 3).map((from) => ({ points: [from, middle], colour: hue(1, theme), width: 1.5 })), toRussia];
  }

  function card(lang: Language, theme: Theme, now: Detour, place: string): [string, string[]] {
    const signal = now.signal(place, year);
    const fill = colourOf(signal, theme);
    const parts = [`<h2 class="card-name">${page.name(place)}</h2>`];
    const notes: string[] = [];
    const strong = oneSided([0, 1], theme, "orange")(1);
    const ends: [string, string] = [String(data.years[0]), String(data.years.at(-1))];
    const step = data.years.indexOf(year);
    const top = (value: number): string => money(lang, value);
    const drawn = (title: string, recorded: (number | null)[], colour: string, possible?: (number | null)[]): string => {
      const label = `${title}: ${recorded.map((value, index) => `${data.years[index]} ${value === null ? "–" : money(lang, value)}`).join(", ")}`;
      const picture = chart({ ends, recorded, now: step, colour, top, label, ...(possible === undefined ? {} : { possible }) });
      return picture === "" ? "" : `<h3>${title}</h3>${picture}`;
    };

    if (place === RUSSIA) {
      parts.push(`<p class="detour-text">${say(lang, "russia_card")}</p>`);
      parts.push(drawn(say(lang, "western_title"), data.years.map((each) => now.direct(each)), hue(1, theme)));
      parts.push(byMonth(lang, theme, place, "monthly_russia"));
      return [parts.join(""), notes];
    }

    const sold = now.sold(place, year);
    if (signal !== "sanctioning" && signal !== "unseen") {
      const swatch = fill === null ? "" : `<i class="card-swatch${fill.hatched === true ? " hatched" : ""}" style="background-color:${fill.colour}"></i>`;
      parts.push(`<p class="detour-signal">${swatch}<span>${say(lang, signal as keyof typeof UI)}</span></p>`);
    }
    if (sold === null) parts.push(`<p class="detour-text">${say(lang, "unseen_card", { year })}</p>`);
    else {
      parts.push(`<p class="card-value">${money(lang, sold)}<span class="detour-unit">${say(lang, "sold_to_russia", { year })}</span></p>`);
      parts.push(`<p class="card-money">${say(lang, "usual", { money: money(lang, now.soldBefore(place)) })}</p>`);
    }
    const sales = data.years.map((each) => now.sold(place, each));
    if (signal === "sanctioning") {
      parts.push(`<p class="detour-text">${say(lang, "sanctioning_card")}</p>`, drawn(say(lang, "sold_title"), sales, strong));
      if (place === "TWN") notes.push(say(lang, "note_taiwan"));
      return [parts.join(""), notes];
    }

    const afterwards = year > Math.max(...BEFORE);
    const showPossible = place !== CHINA && sales.some((value) => (value ?? 0) > 0);
    const most = data.years.map((each) => (each > Math.max(...BEFORE) ? now.possible(place, each) : null));
    parts.push(drawn(say(lang, "sold_title"), sales, strong, showPossible ? most : undefined));
    if (showPossible) {
      const line = (dashed: string): string => `<svg viewBox="0 0 20 4"><line class="${dashed}" x1="0" x2="20" y1="2" y2="2" stroke="${strong}" stroke-width="2"/></svg>`;
      parts.push(`<p class="detour-key"><span>${line("")}${say(lang, "recorded")}</span><span>${line("dashed")}${say(lang, "possible")}</span></p>`);
      const now_possible = now.possible(place, year);
      if (afterwards && now_possible !== null && now_possible >= 50) parts.push(`<p class="detour-text">${say(lang, "possible_now", { year, money: money(lang, now_possible) })}</p>`);
    }
    parts.push(drawn(say(lang, "bought_title"), data.years.map((each) => now.bought(place, each)), hue(1, theme)));
    const others = now.otherGrowth(place, year);
    const usual = now.boughtBefore(place);
    if (afterwards && others !== null && usual > 0) {
      const times = (value: number): string => formatNumber(lang, value, { digits: 1 });
      parts.push(`<p class="detour-text">${say(lang, "growth", { these: times(now.bought(place, year) / usual), others: times(others) })}</p>`);
    }

    const risen = sold === null || !afterwards ? [] : now.goods(place, year).filter((good) => good.sold - good.soldBefore >= 100).slice(0, 4);
    if (risen.length > 0) {
      const rows = risen.map(({ code, sold: value, bought }) => `<tr><th scope="row">${GOODS[code]?.[lang] ?? code}</th><td>${short(lang, value)}</td><td>${short(lang, bought)}</td></tr>`).join("");
      parts.push(
        `<h3>${say(lang, "rose_most")}</h3><table class="detour-table"><thead><tr><th>${lang === "it" ? "Milioni di $" : "$ million"}</th><th scope="col">${say(lang, "col_sold")}</th><th scope="col">${say(lang, "col_bought")}</th></tr></thead><tbody>${rows}</tbody></table>`,
      );
    }
    parts.push(byMonth(lang, theme, place, "monthly_title"));
    const [came, before] = [arrived(facts, place, year), arrived(facts, place, USUAL_YEAR) ?? arrived(facts, place, 2019)];
    if (group === null && afterwards && came !== null && before !== null) {
      const beforeYear = arrived(facts, place, USUAL_YEAR) === null ? 2019 : USUAL_YEAR;
      parts.push(`<p class="detour-text">${say(lang, "arrived", { year, share: formatShare(lang, came), before: beforeYear, usual: formatShare(lang, before) })}</p>`);
    }

    if (signal === "large") notes.push(say(lang, "note_large", { share: formatShare(lang, (sold ?? 0) / now.bought(place, year), { digits: 1 }) }));
    if (signal === "china") notes.push(say(lang, "note_china"));
    if (signal === "sales") notes.push(say(lang, "note_sales"));
    const home = risen.find((good) => place !== CHINA && good.sold >= 5000 && good.sold > 2 * good.bought);
    if (home !== undefined && signal !== "sales") {
      const name = GOODS[home.code]?.[lang] ?? home.code;
      notes.push(say(lang, "note_home", { good: name.charAt(0).toLowerCase() + name.slice(1), sold: money(lang, home.sold), bought: money(lang, home.bought) }));
    }
    if (place === "ARM") notes.push(say(lang, "note_armenia"));
    if (year === data.provisional && sold !== null) notes.push(say(lang, "note_provisional"));
    return [parts.join(""), notes];
  }

  /** Thousands of dollars as millions, for the table. */
  const short = (lang: Language, thousands: number): string => formatNumber(lang, thousands / 1000, { digits: thousands < 9950 ? 1 : 0 });

  function byMonth(lang: Language, theme: Theme, place: string, title: "monthly_title" | "monthly_russia"): string {
    const values = monthly(exportsByMonth, place, group === null ? null : data.groups.indexOf(group));
    if (values === null) return "";
    const { months } = exportsByMonth;
    const highest = values.indexOf(Math.max(...values));
    const words = say(lang, "monthly_text", { money: money(lang, values[highest] ?? 0, "€"), month: monthName(lang, months[highest] ?? ""), last: monthName(lang, months.at(-1) ?? "") });
    const picture = chart({
      ends: [months[0]?.slice(0, 4) ?? "", months.at(-1)?.slice(0, 4) ?? ""],
      recorded: values,
      colour: hue(1, theme),
      top: (value) => money(lang, value, "€"),
      label: words,
    });
    return picture === "" ? "" : `<h3>${say(lang, title)}</h3>${picture}<p class="detour-text">${escapeHtml(words)}</p>`;
  }

  const page: Page = new Page({
    title: UI.title,
    intro: UI.intro,
    home: HOME,
    about: (lang) => about(lang, facts),
    settings: () => ({ g: group ?? "", y: String(year), s: story?.id ?? "" }),
    table: (lang) => {
      const now = detour(group);
      const names: Record<string, Words> = Object.fromEntries(shapes.map(({ id, name }) => [id, name]));
      const whole = (value: number | null): number | string => (value === null ? "" : Math.round(value));
      return {
        file: `sanctions-detour-${group ?? "all"}-${year}.csv`,
        rows: [
          ["code", "country", "signal", "sold_to_russia_thousand_usd", "sold_before", "bought_from_sanctioning_thousand_usd", "bought_before", "possible_detour_at_most"],
          ...now
            .others()
            .sort()
            .map((id) => [
              id,
              names[id]?.[lang] ?? id,
              now.signal(id, year),
              whole(now.sold(id, year)),
              whole(now.soldBefore(id)),
              whole(now.bought(id, year)),
              whole(now.boughtBefore(id)),
              id === CHINA ? "" : whole(now.possible(id, year)),
            ]),
        ],
      };
    },
    render: ({ lang, theme, shown, chosen, map }) => {
      const now = detour(group);
      const fills = new Map<string, Fill>();
      for (const { id } of shapes) {
        const fill = colourOf(now.signal(id, year), theme);
        if (fill !== null) fills.set(id, fill);
      }
      map.setFills(fills);
      map.setRoutes(routes(now, chosen, theme));
      showControls(lang, now);
      page.setLegend(legend(lang, theme));
      if (shown === null) page.setCard(`<p class="card-hint">${say(lang, "choose")}</p>`);
      else page.setCard(...card(lang, theme, now, shown));
    },
  });
  page.controls.append(stories, goods, slider.element, summary);
  page.setShapes(shapes);
});
