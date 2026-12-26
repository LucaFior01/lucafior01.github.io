// The page: which passages are closed, what that does to each country, and the routes of the chosen one.

import worldUrl from "../website/boundaries/world.topo.json?url";
import { hue, twoSided, type Scale, type Theme } from "../website/shared/colour";
import { barLegend, keyLegend } from "../website/shared/legend";
import type { Fill, Route } from "../website/shared/map";
import { Page, start } from "../website/shared/page";
import { loadTopology, shapesOf } from "../website/shared/shapes";
import { formatNumber, formatShare, type Language } from "../website/shared/words";
import { about } from "./about";
import lanesUrl from "./data/lanes.json?url";
import tradeUrl from "./data/trade.json?url";
import type { LanesFile } from "./lanes";
import { days, Model, type Effect, type Outcome, type Partner, type TradeFile } from "./model";
import "./straits.css";
import { HORMUZ_NOW, INTRO, PASSAGES, STORIES, text, TITLE } from "./words";

const START = ["suez"];
/** The top of the colour scale: routes twice as long. */
const TOP = 1;
const SOME_CUT = 0.1;
const MOST_CUT = 0.5;
/** Smaller changes than this are shown as none. */
const VISIBLE = 0.0005;
const LARGE = 10e9; // dollars of trade by sea, to be ranked
const ROWS = 5;

/** Square roots, so a detour of a few percent is still told apart. The legend is drawn with the same scale. */
function lengthScale(theme: Theme): Scale {
  const scale = twoSided([-1, 0, 1], theme);
  return (longer) => scale(Math.sqrt(Math.max(0, longer) / TOP));
}

function readClosed(query: string): Set<string> {
  const asked = new URLSearchParams(query).get("s");
  if (asked === null) return new Set(START);
  return new Set(asked.split(",").filter((id) => id in PASSAGES));
}

const same = (a: ReadonlySet<string>, b: readonly string[]): boolean => a.size === b.length && b.every((id) => a.has(id));

/** Whether the share cut off says more about a country than how much longer its routes get. */
const mostlyCut = ({ cut, longer }: Effect): boolean => cut >= SOME_CUT || (longer < VISIBLE && cut >= VISIBLE);

/** How badly trade with a partner is hit: its value times the extra way, and no way at all counts as the longest. */
function harm({ value, before, now, cut }: Partner): number {
  return value * (cut * 20_000 + (1 - cut) * (now - before));
}

async function load<T>(url: string): Promise<T> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as T;
}

start(async () => {
  const [world, lanes, trade] = await Promise.all([loadTopology(worldUrl), load<LanesFile>(lanesUrl), load<TradeFile>(tradeUrl)]);
  const model = new Model(lanes, trade);
  const shapes = shapesOf(world);
  let closed = readClosed(window.location.search);
  let outcome: Outcome | null = null;
  let partner: string | null = new URLSearchParams(window.location.search).get("p");
  let run = 0;

  const controls = document.createElement("div");
  controls.className = "straits";

  async function close(next: Set<string>): Promise<void> {
    closed = next;
    run += 1;
    const mine = run;
    page.changed();
    const result = await model.run(next, () => mine !== run);
    if (result === null || mine !== run) return;
    outcome = result;
    page.changed();
  }

  function toggle(id: string): void {
    const next = new Set(closed);
    if (!next.delete(id)) next.add(id);
    void close(next);
  }

  const page: Page = new Page({
    title: TITLE,
    intro: INTRO,
    home: { lon: 40, lat: 18, zoom: 1 },
    about,
    settings: () => ({
      s: same(closed, START) ? "" : closed.size === 0 ? "none" : [...closed].join(","),
      p: page.chosen === null ? "" : (partner ?? ""),
    }),
    onMarker: toggle,
    table: (lang) => ({
      file: "straits.csv",
      rows: [
        ["code", "country", "sea_trade_usd", "route_longer", "extra_days", "share_detoured", "share_cut_off"],
        ...shapes.flatMap(({ id, name }) => {
          const effect = outcome?.effects.get(id);
          if (effect === undefined) return [];
          const extra = days(effect.now - effect.before);
          return [[id, name[lang], Math.round(effect.value), ...[effect.longer, extra, effect.detoured, effect.cut].map((x) => Number(x.toFixed(4)))]];
        }),
      ],
    }),
    render: ({ lang, theme, shown, chosen, map }) => {
      const scale = lengthScale(theme);
      const colour = (effect: Effect): string => (effect.cut >= SOME_CUT ? hue(0, theme) : scale(effect.longer < VISIBLE ? 0 : effect.longer));
      const fills = new Map<string, Fill>();
      for (const [id, effect] of outcome?.effects ?? []) {
        if (effect.value > 0) fills.set(id, { colour: colour(effect), hatched: effect.cut >= SOME_CUT && effect.cut <= MOST_CUT });
      }
      map.setFills(fills);
      map.setMarkers(
        lanes.passages.map(({ id, place }) => ({
          id,
          place,
          label: PASSAGES[id]?.[lang] ?? id,
          colour: closed.has(id) ? hue(0, theme) : hue(1, theme),
          crossed: closed.has(id),
        })),
      );
      const effect = shown === null ? undefined : outcome?.effects.get(shown);
      page.setLegend(
        barLegend(lang, {
          title: text(lang, "legend"),
          scale,
          low: 0,
          high: TOP,
          ticks: [0.25, 0.5],
          format: (share) => formatShare(lang, share, { signed: true }),
          words: ["", text(lang, "or_more")],
          marked: effect === undefined || effect.cut >= SOME_CUT ? null : effect.longer,
        }) +
          keyLegend("", [
            { label: text(lang, "some_cut"), colour: hue(0, theme), hatched: true },
            { label: text(lang, "most_cut"), colour: hue(0, theme) },
          ]),
      );
      showControls(lang);
      const partners = chosen !== null && outcome !== null && trade.countries.includes(chosen) ? hardest(chosen, outcome) : [];
      const drawn = partners.find(({ code }) => code === partner) ?? partners[0];
      map.setRoutes(chosen === null || outcome === null || drawn === undefined ? [] : routes(chosen, drawn.code, theme, outcome));
      if (shown === null) showRanking(lang, colour);
      else showCountry(shown, effect, lang, theme, colour, shown === chosen ? partners : [], drawn?.code);
    },
  });

  function hardest(code: string, now: Outcome): Partner[] {
    const all = model.partners(code, now);
    const hit = all.filter((other) => harm(other) > 0).sort((a, b) => harm(b) - harm(a));
    const rows = (hit.length > 0 ? hit : all).slice(0, ROWS);
    const kept = all.find((other) => other.code === partner);
    return kept === undefined || rows.includes(kept) ? rows : [...rows.slice(0, ROWS - 1), kept];
  }

  /** The usual route, dashed, and the new one where it differs. */
  function routes(code: string, other: string, theme: Theme, { km, closed: shut }: Outcome): Route[] {
    const ends = model.busiest(code, other, km);
    if (ends === null) return [];
    const usual = model.lanes.path(...ends, model.lanes.blocked(new Set()));
    const now = model.lanes.path(...ends, model.lanes.blocked(shut));
    const drawn: Route[] = [];
    if (usual !== null) drawn.push({ points: usual, colour: hue(1, theme), width: 2.4, dashed: true });
    if (now !== null && String(now) !== String(usual)) drawn.push({ points: now, colour: hue(0, theme), width: 2.8 });
    return drawn;
  }

  function showControls(lang: Language): void {
    const chip = (attribute: string, label: string, pressed: boolean): string =>
      `<button type="button" class="chip" ${attribute} aria-pressed="${pressed}">${label}</button>`;
    const story = STORIES.find((one) => same(closed, one.closed));
    const share = (part: number): string => formatShare(lang, part, { digits: part > 0 && part < 0.1 ? 1 : 0 });
    const summary =
      outcome === null || outcome.closed !== closed
        ? text(lang, "working")
        : closed.size === 0
          ? text(lang, "nothing")
          : [
              outcome.world.detoured > 0 ? text(lang, "world_detoured", { share: share(outcome.world.detoured) }) : "",
              outcome.world.cut > 0 ? text(lang, outcome.world.detoured > 0 ? "world_cut_too" : "world_cut", { share: share(outcome.world.cut) }) : "",
            ].join(" ");
    const html = `
      <div><h2>${text(lang, "passages")}</h2>
        <div class="chips">${lanes.passages.map(({ id }) => chip(`data-passage="${id}"`, PASSAGES[id]?.[lang] ?? id, closed.has(id))).join("")}</div></div>
      <p class="straits-world" aria-live="polite">${summary}</p>
      ${closed.size === 0 ? "" : `<button type="button" class="straits-link" data-reopen>${text(lang, "reopen")}</button>`}
      <div><h2>${text(lang, "stories")}</h2>
        <div class="chips">${STORIES.map(({ name }, k) => chip(`data-story="${k}"`, name[lang], story === STORIES[k])).join("")}</div>
        ${story === undefined ? "" : `<p>${story.text[lang]}</p>`}
        ${closed.has("hormuz") ? `<p>${HORMUZ_NOW[lang]}</p>` : ""}</div>`;
    if (controls.dataset["html"] === html) return; // so a pressed button keeps the focus
    const focused = controls.contains(document.activeElement) ? selectorOf(document.activeElement as HTMLElement) : null;
    controls.dataset["html"] = html;
    controls.innerHTML = html;
    if (focused !== null) controls.querySelector<HTMLElement>(focused)?.focus({ preventScroll: true });
  }

  const daysText = (lang: Language, km: number): string => {
    const extra = days(km);
    return formatNumber(lang, extra, { digits: extra >= 0.05 && extra < 10 ? 1 : 0 });
  };

  function showCountry(
    code: string,
    effect: Effect | undefined,
    lang: Language,
    theme: Theme,
    colour: (effect: Effect) => string,
    partners: Partner[],
    drawn: string | undefined,
  ): void {
    const name = `<h2 class="card-name">${page.name(code)}</h2>`;
    if (effect === undefined || effect.value === 0) return page.setCard(`${name}<p class="card-value">–</p>`);
    const share = (part: number): string => formatShare(lang, part, { digits: part > 0 && part < 0.1 ? 1 : 0 });
    const isolated = mostlyCut(effect);
    const headline = isolated ? share(effect.cut) : formatShare(lang, effect.longer, { signed: true, digits: effect.longer > 0 && effect.longer < 0.1 ? 1 : 0 });
    const km = (value: number): string => formatNumber(lang, Math.round(value / 100) * 100, { suffix: " km" });
    const row = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
    const rows = [
      row(text(lang, "way"), effect.now === 0 ? "–" : effect.now - effect.before < 50 ? km(effect.now) : `${km(effect.before)} → ${km(effect.now)}`),
      row(text(lang, "extra"), text(lang, "days", { n: daysText(lang, effect.now - effect.before) })),
      row(text(lang, "detoured"), share(effect.detoured)),
      row(text(lang, "cut"), share(effect.cut)),
      row(text(lang, "value"), text(lang, "billion", { n: formatNumber(lang, effect.value / 1e9, { digits: effect.value < 1e10 ? 1 : 0 }) })),
    ].join("");
    const list = partners
      .map((other) => {
        const extra = other.now - other.before;
        const change = (): string => {
          if (closed.size === 0) return km(other.before);
          if (other.cut > 0.99) return text(lang, "no_route");
          if (other.cut >= 0.01) return text(lang, "part_no_route", { share: share(other.cut) });
          return days(extra) < 0.05 ? text(lang, "unchanged") : text(lang, "days_short", { n: daysText(lang, extra) });
        };
        return `<li><button type="button" data-partner="${other.code}" aria-pressed="${other.code === drawn}"><span>${page.name(other.code)}</span><span>${change()}</span></button></li>`;
      })
      .join("");
    const anyHit = partners.some((other) => harm(other) > 0);
    const now = partners.find((other) => other.code === drawn);
    const moved = now !== undefined && now.cut <= 0.99 && days(now.now - now.before) >= 0.05;
    const key = `<p class="straits-key"><span style="--line:${hue(1, theme)}" class="usual">${text(lang, "before")}</span>${moved ? `<span style="--line:${hue(0, theme)}">${text(lang, "now")}</span>` : ""}</p>`;
    const notes = [];
    const gateway = trade.gateways[code];
    if (gateway !== undefined) notes.push(text(lang, "gateway", { place: page.name(gateway) }));
    if (code === "TWN") notes.push(text(lang, "taiwan"));
    page.setCard(
      `${name}<p class="card-value"><i class="card-swatch" style="background:${colour(effect)}"></i>${headline}</p>
       <p class="card-note">${text(lang, isolated ? "cut_off" : "longer")}</p>
       <dl class="card-rows straits-rows">${rows}</dl>
       ${list === "" ? "" : `<h3>${text(lang, anyHit ? "partners" : "partners_open")}</h3><ul class="straits-list">${list}</ul>${key}`}`,
      notes,
    );
  }

  function showRanking(lang: Language, colour: (effect: Effect) => string): void {
    const pick = `<p class="card-hint">${text(lang, "pick")}</p>`;
    if (outcome === null || outcome.closed.size === 0) return page.setCard(pick);
    const worst = [...outcome.effects]
      .filter(([, { value, cut, longer }]) => value >= LARGE && (cut >= VISIBLE || longer >= VISIBLE))
      // First those cut off, then those with the longest detours.
      .sort(([, a], [, b]) => Number(mostlyCut(b)) - Number(mostlyCut(a)) || (mostlyCut(a) ? b.cut - a.cut : b.longer - a.longer))
      .slice(0, 8);
    const rows = worst
      .map(([code, effect]) => {
        const figure = mostlyCut(effect) ? text(lang, "short_cut", { share: formatShare(lang, effect.cut) }) : formatShare(lang, effect.longer, { signed: true });
        return `<li><button type="button" data-country="${code}"><span><i class="card-swatch" style="background:${colour(effect)}"></i>${page.name(code)}</span><span>${figure}</span></button></li>`;
      })
      .join("");
    page.setCard(`${pick}<h3>${text(lang, "hardest")}</h3><ul class="straits-list">${rows}</ul><p class="card-note">${text(lang, "hardest_note")}</p>`);
  }

  document.addEventListener("click", (event) => {
    const button = (event.target as HTMLElement).closest<HTMLElement>("button");
    if (button === null) return;
    const { passage, story, reopen, country, partner: other } = button.dataset;
    if (passage !== undefined) toggle(passage);
    else if (story !== undefined) void close(new Set(STORIES[Number(story)]?.closed));
    else if (reopen !== undefined) void close(new Set());
    else if (country !== undefined) page.choose(country);
    else if (other !== undefined) {
      partner = other;
      page.changed();
      requestAnimationFrame(() => document.querySelector<HTMLElement>(`[data-partner="${other}"]`)?.focus({ preventScroll: true }));
    }
  });

  page.controls.append(controls);
  page.setShapes(shapes);
  void close(closed);
});

function selectorOf(element: HTMLElement): string | null {
  const { passage, story } = element.dataset;
  if (passage !== undefined) return `[data-passage="${passage}"]`;
  return story === undefined ? null : `[data-story="${story}"]`;
}
