// House prices against incomes: the page.

import { hue, oneSided } from "../../shared/colour";
import { barLegend, keyLegend } from "../../shared/legend";
import type { Fill } from "../../shared/map";
import { Page, start } from "../../shared/page";
import { loadTopology, shapesOf } from "../../shared/shapes";
import { Slider } from "../../shared/slider";
import { formatNumber, formatShare, type Language, type Words } from "../../shared/words";
import { about } from "./about";
import outlinesUrl from "./data/towns.topo.json?url";
import townsUrl from "./data/towns.json?url";
import { burden, LOCAL, median, ranks, readTowns, typed, type Deal, type TownFile } from "./figures";

/** Below this many taxpayers, one rich resident moves the average. */
const FEW = 200;
/** Colours run between these, chosen so that about one town in twenty is beyond each end. */
const RANGE: Record<Deal, [number, number]> = { buy: [2, 9], rent: [0.05, 0.35] };
const YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 12, 15, 20];
const SHARES = [0.1, 0.15, 0.2, 0.25, 0.3, 0.35, 0.4, 0.5];

const W = {
  title: { en: "House prices against incomes", it: "Il prezzo delle case e i redditi" },
  intro: {
    en: "What a home costs in each Italian town, measured in the income of the people who live there. Or in yours.",
    it: "Quanto costa una casa in ogni comune italiano, misurato nel reddito di chi ci vive. O nel tuo.",
  },
  buy: { en: "Buy", it: "Comprare" },
  rent: { en: "Rent", it: "Affittare" },
  local: { en: "Local incomes", it: "Redditi locali" },
  mine: { en: "My income", it: "Il mio reddito" },
  income: { en: "Income, € a year before tax", it: "Reddito lordo, € l'anno" },
  size: { en: "Home, m²", it: "Casa, m²" },
  private: { en: "Your income stays on this page. It isn't put in the link.", it: "Il tuo reddito resta in questa pagina e non finisce nel link." },
  limit_buy: { en: "At most, years of income", it: "Al massimo, anni di reddito" },
  limit_rent: { en: "At most, share of income", it: "Al massimo, quota del reddito" },
  legend_buy: { en: "Years of local income for an 80 m² home", it: "Anni di reddito locale per una casa di 80 m²" },
  legend_rent: { en: "Share of local income to rent 80 m²", it: "Quota del reddito locale per affittare 80 m²" },
  legend_mine: { en: "A home of {m} m² on {income} a year", it: "Una casa di {m} m² con {income} l'anno" },
  period: { en: "Prices {prices}, incomes {incomes}", it: "Prezzi {prices}, redditi {incomes}" },
  within: { en: "Within your limit", it: "Entro il tuo limite" },
  beyond: { en: "Beyond it", it: "Oltre il limite" },
  fits: { en: "{n} of {all} towns are within your limit.", it: "{n} comuni su {all} sono entro il tuo limite." },
  hint: { en: "Choose a town. In the typical one: {value}.", it: "Scegli un comune. In quello tipico: {value}." },
  years: { en: "{n} years of income", it: "{n} anni di reddito" },
  share: { en: "{n} of income on rent", it: "{n} del reddito in affitto" },
  rank: { en: "Least affordable: {n} of {all}", it: "Tra i meno accessibili: {n} su {all}" },
  price: { en: "Average price", it: "Prezzo medio" },
  range: { en: "Cheapest and dearest zone", it: "Zona meno e più cara" },
  rent_row: { en: "Rent", it: "Affitto" },
  income_row: { en: "Average income", it: "Reddito medio" },
  total: { en: "Home of {m} m²", it: "Casa di {m} m²" },
  few: {
    en: "Only {n} people here declare an income, so one of them can move the average.",
    it: "Qui solo {n} persone dichiarano un reddito: una sola può spostare la media.",
  },
  no_figure: { en: "OMI gives no figure for this town.", it: "L'OMI non ha quotazioni per questo comune." },
} satisfies Record<string, Words>;

const fill = (text: string, values: Record<string, string>): string => text.replace(/\{(\w+)\}/g, (whole, key: string) => values[key] ?? whole);

/** A row of buttons of which one is on. */
function choice<T extends string>(options: Record<T, Words>, current: () => T, set: (value: T) => void) {
  const element = document.createElement("div");
  element.className = "chips";
  const buttons = (Object.keys(options) as T[]).map((value) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "chip";
    button.addEventListener("click", () => set(value));
    return { value, button };
  });
  element.append(...buttons.map(({ button }) => button));
  const show = (lang: Language): void => {
    for (const { value, button } of buttons) {
      button.textContent = options[value][lang];
      button.setAttribute("aria-pressed", String(value === current()));
    }
  };
  return { element, show };
}

/** A number the visitor types. It counts once it is between the limits. */
function numberField(label: Words, value: number, [low, high, step]: [number, number, number], set: (value: number) => void) {
  const element = document.createElement("label");
  element.className = "field";
  const caption = document.createElement("span");
  const input = document.createElement("input");
  Object.assign(input, { type: "number", min: String(low), max: String(high), step: String(step), value: String(value) });
  input.addEventListener("input", () => {
    const number = typed(input.value, low, high);
    input.setAttribute("aria-invalid", String(number === null));
    if (number !== null) set(number);
  });
  element.append(caption, input);
  return { element, show: (lang: Language): void => void (caption.textContent = label[lang]) };
}

start(async () => {
  const [outlines, file] = await Promise.all([
    loadTopology(outlinesUrl),
    fetch(townsUrl).then((response) => {
      if (!response.ok) throw new Error(`${townsUrl}: ${response.status}`);
      return response.json() as Promise<TownFile>;
    }),
  ]);
  const towns = readTowns(file);

  // Several towns share a name: those also get their province.
  const plain = shapesOf(outlines);
  const uses = new Map<string, number>();
  for (const { name } of plain) uses.set(name.it, (uses.get(name.it) ?? 0) + 1);
  const shapes = plain.map((shape) => {
    const province = towns.get(shape.id)?.province;
    if ((uses.get(shape.name.it) ?? 0) < 2 || province === undefined) return shape;
    const name = `${shape.name.it} (${province})`;
    return { ...shape, name: { en: name, it: name } };
  });

  const query = new URLSearchParams(window.location.search);
  let deal: Deal = query.get("deal") === "rent" ? "rent" : "buy";
  let whose: "local" | "mine" = query.get("whose") === "mine" ? "mine" : "local";
  let income = 25_000;
  let size = typed(query.get("m2") ?? "", 20, 400) ?? 80;
  let limitYears = YEARS.find((step) => String(step) === query.get("years")) ?? 5;
  let limitShare = SHARES.find((step) => String(step) === query.get("share")) ?? 0.3;

  const changed = (): void => page.changed();
  const deals = choice({ buy: W.buy, rent: W.rent }, () => deal, (value) => {
    deal = value;
    changed();
  });
  const people = choice({ local: W.local, mine: W.mine }, () => whose, (value) => {
    whose = value;
    changed();
  });
  const incomeField = numberField(W.income, income, [1000, 1_000_000, 1000], (value) => {
    income = value;
    changed();
  });
  const sizeField = numberField(W.size, size, [20, 400, 5], (value) => {
    size = value;
    changed();
  });
  const years = new Slider({
    steps: YEARS,
    start: limitYears,
    text: String,
    label: (lang) => W.limit_buy[lang],
    onChange: (step) => {
      limitYears = step;
      changed();
    },
  });
  const share = new Slider({
    steps: SHARES,
    start: limitShare,
    text: (step, lang) => formatShare(lang, step),
    label: (lang) => W.limit_rent[lang],
    onChange: (step) => {
      limitShare = step;
      changed();
    },
  });
  const note = document.createElement("p");
  const count = document.createElement("p");
  count.setAttribute("aria-live", "polite");
  const own = [incomeField.element, sizeField.element, years.element, share.element, count, note];

  const page: Page = new Page({
    title: W.title,
    intro: W.intro,
    home: [[6.6, 35.5], [18.6, 47.1]],
    about: (lang) => about(lang, file.prices, file.incomes),
    settings: () => ({
      deal: deal === "rent" ? "rent" : "",
      whose: whose === "mine" ? "mine" : "",
      m2: whose === "mine" ? String(size) : "",
      years: whose === "mine" && deal === "buy" ? String(limitYears) : "",
      share: whose === "mine" && deal === "rent" ? String(limitShare) : "",
    }),
    table: () => ({
      file: `house-prices-${file.incomes}.csv`,
      rows: [
        ["istat", "town", "province", "income_eur", "price_eur_m2", "rent_eur_m2_month", "years_80m2", "rent_share_80m2"],
        ...shapes.flatMap(({ id, name }) => {
          const town = towns.get(id);
          if (town === undefined) return [];
          const part = burden(town, "rent", LOCAL);
          return [[id, name.it, town.province, town.income, town.price, town.rent ?? "", burden(town, "buy", LOCAL)!.toFixed(2), part?.toFixed(3) ?? ""]];
        }),
      ],
    }),
    render: ({ lang, theme, shown, map }) => {
      const mine = whose === "mine";
      const buyer = mine ? { income, size } : LOCAL;
      const limit = deal === "buy" ? limitYears : limitShare;
      const short = (value: number): string => (deal === "buy" ? formatNumber(lang, value, { digits: 1 }) : formatShare(lang, value));
      const long = (value: number): string => fill(W[deal === "buy" ? "years" : "share"][lang], { n: short(value) });
      const euros = (value: number, digits = 0): string => `€\u00a0${formatNumber(lang, value, { digits })}`;

      const burdens = new Map<string, number>();
      for (const { id } of shapes) {
        const town = towns.get(id);
        const value = town === undefined ? null : burden(town, deal, buyer);
        if (value !== null) burdens.set(id, value);
      }

      const scale = oneSided(RANGE[deal], theme);
      const yes = hue(1, theme, 0.85);
      const no = hue(0, theme, 0.2);
      const fills = new Map<string, Fill>();
      for (const [id, value] of burdens) fills.set(id, { colour: mine ? (value <= limit ? yes : no) : scale(value) });
      map.setFills(fills);

      for (const control of [deals, people, incomeField, sizeField, years, share]) control.show(lang);
      for (const element of own) element.hidden = !mine;
      years.element.hidden = !mine || deal !== "buy";
      share.element.hidden = !mine || deal !== "rent";
      note.textContent = W.private[lang];
      const all = formatNumber(lang, burdens.size);
      const within = [...burdens.values()].filter((value) => value <= limit).length;
      count.textContent = fill(W.fits[lang], { n: formatNumber(lang, within), all });

      const value = shown === null ? null : (burdens.get(shown) ?? null);
      const [low, high] = RANGE[deal];
      const [year, half] = file.prices.split("/");
      const prices = `${year} ${lang === "it" ? (half === "1" ? "(1° semestre)" : "(2° semestre)") : half === "1" ? "(first half)" : "(second half)"}`;
      const period = `<p class="card-note">${fill(W.period[lang], { prices, incomes: String(file.incomes) })}</p>`;
      page.setLegend(
        (mine
          ? keyLegend(fill(W.legend_mine[lang], { m: String(size), income: euros(income) }), [{ label: W.within[lang], colour: yes }, { label: W.beyond[lang], colour: no }])
          : barLegend(lang, {
              title: W[deal === "buy" ? "legend_buy" : "legend_rent"][lang],
              scale,
              low,
              high,
              ticks: deal === "buy" ? [5] : [0.2],
              format: (tick) => (tick === low ? "≤ " : tick === high ? "≥ " : "") + (deal === "buy" ? formatNumber(lang, tick) : formatShare(lang, tick)),
              marked: value,
            })) + period,
      );

      if (shown === null) {
        page.setCard(`<p class="card-hint">${fill(W.hint[lang], { value: long(median([...burdens.values()])) })}</p>`);
        return;
      }
      const town = towns.get(shown);
      const name = `<h2 class="card-name">${page.name(shown)}</h2>`;
      if (town === undefined) {
        page.setCard(name, [W.no_figure[lang]]);
        return;
      }
      const row = (label: string, text: string): string => `<div><dt>${label}</dt><dd>${text}</dd></div>`;
      const place = ranks(burdens).get(shown);
      page.setCard(
        `${name}<p class="card-value">${value === null ? "–" : short(value)}</p>
        <p class="card-money">${value === null ? "" : long(value).slice(short(value).length + 1)}</p>
        ${place === undefined ? "" : `<p class="card-note">${fill(W.rank[lang], { n: formatNumber(lang, place), all })}</p>`}
        <h3>${fill(W.total[lang], { m: String(buyer.size) })}</h3>
        <dl class="card-rows">
          ${row(W.price[lang], euros(town.price * buyer.size))}
          ${town.rent === null ? "" : row(W.rent_row[lang], `${euros(town.rent * buyer.size)} / ${lang === "it" ? "mese" : "month"}`)}
        </dl>
        <h3>${lang === "it" ? "Il comune" : "The town"}</h3>
        <dl class="card-rows">
          ${row(W.income_row[lang], euros(town.income))}
          ${row(W.price[lang], `${euros(town.price)}/m²`)}
          ${town.cheapest === town.dearest ? "" : row(W.range[lang], `${euros(town.cheapest)}–${formatNumber(lang, town.dearest)}`)}
        </dl>`,
        [
          ...(value === null ? [W.no_figure[lang]] : []),
          ...(town.taxpayers < FEW ? [fill(W.few[lang], { n: formatNumber(lang, town.taxpayers) })] : []),
        ],
      );
    },
  });
  page.controls.append(deals.element, people.element, ...own);
  page.setShapes(shapes);
});
