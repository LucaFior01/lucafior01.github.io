// The page: product, year and "switch off" controls around the shared map.

import worldUrl from "../website/boundaries/world.topo.json?url";
import { hue, oneSided, type Theme } from "../website/shared/colour";
import { barLegend, keyLegend, type KeyEntry } from "../website/shared/legend";
import type { Fill } from "../website/shared/map";
import { Page, start } from "../website/shared/page";
import { joined, loadTopology, shapesOf } from "../website/shared/shapes";
import { Slider } from "../website/shared/slider";
import { escapeHtml, formatShare, type Language, type Words } from "../website/shared/words";
import { about } from "./about";
import flowsUrl from "./data/flows.json?url";
import { ELSEWHERE, EU, MEMBERS, Market, isPartOf, isSilent, type Data } from "./market";
import "./style.css";
import { trend } from "./trend";
import { PRODUCTS, STORIES, UI, money, say, summary, withArticle, type Product, type Story } from "./words";

/** Places the UN counts with another country, coloured with it. */
const COUNTED_WITH: Record<string, string> = { PRI: "USA", VIR: "USA", LIE: "CHE", MCO: "FRA" };
/** Shares below this all look the same, so that small ones don't crowd the scale. */
const PALEST = 0.2;
const START_YEAR = 2023;

/** Three hues at most, which people with colour blindness can still tell apart; the rest is grey. */
function hueOf(seller: string, third: string): number {
  if (seller === "CHN") return 0;
  if (isPartOf(seller, EU)) return 1;
  return seller === third ? 2 : 7;
}
/** Grey starts darker, or it would look like the places without data. */
function supplierColour(index: number, share: number, theme: Theme): string {
  const strength = Math.max(0, (share - PALEST) / (1 - PALEST));
  return hue(index, theme, index === 7 ? 0.35 + 0.65 * strength : strength);
}
const switchedOff = (theme: Theme): string => (theme === "light" ? "#6f6c65" : "#8a8983");

function chip(text: string, press: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.textContent = text;
  button.addEventListener("click", press);
  return button;
}

function block(...children: Node[]): HTMLDivElement {
  const element = document.createElement("div");
  element.append(...children);
  return element;
}

start(async () => {
  const [world, data] = await Promise.all([
    loadTopology(worldUrl),
    fetch(flowsUrl).then(async (response) => {
      if (!response.ok) throw new Error(`${flowsUrl}: ${response.status}`);
      return (await response.json()) as Data;
    }),
  ]);
  const names: Record<string, Words> = { ...Object.fromEntries(shapesOf(world).map(({ id, name }) => [id, name])), TWN: UI.taiwan, [EU]: UI.eu, [ELSEWHERE]: UI.elsewhere };
  const partners = new Set(Object.values(COUNTED_WITH));
  const whole = (code: string): string | null => COUNTED_WITH[code] ?? (partners.has(code) ? code : null);
  const rename = (shapes: ReturnType<typeof shapesOf>) => shapes.map((shape) => ({ ...shape, name: names[shape.id] ?? shape.name }));
  const separate = rename(joined(world, whole, names));
  const together = rename(joined(world, (code) => (MEMBERS.has(whole(code) ?? code) ? EU : whole(code)), names));

  const query = new URLSearchParams(window.location.search);
  let product: Product = PRODUCTS.find(({ id }) => id === query.get("p")) ?? (PRODUCTS[0] as Product);
  let year = data.years.find((step) => String(step) === query.get("y")) ?? START_YEAR;
  let asOne = query.get("eu") !== "0";
  let off: string | null = query.get("off");
  if (off !== null && (names[off] === undefined || off === ELSEWHERE || (asOne && MEMBERS.has(off)))) off = null;
  let story = STORIES.find(({ id }) => id === query.get("s")) ?? null;

  const markets = new Map<string, Market>();
  function market(of: string, during: number, one: boolean): Market {
    const key = `${of} ${during} ${one}`;
    const known = markets.get(key) ?? new Market(data, of, during, one);
    markets.set(key, known);
    return known;
  }
  const plainName = (code: string, lang: Language): string => names[code]?.[lang] ?? code;

  /** Any change by hand leaves the story, whose text would no longer fit the map. */
  function change(update: () => void): void {
    story = null;
    update();
    page.changed();
  }
  function setOff(code: string | null): void {
    change(() => (off = code));
  }
  function setAsOne(one: boolean): void {
    asOne = one;
    if (one && off !== null && MEMBERS.has(off)) off = EU;
    const member = one && page.chosen !== null && MEMBERS.has(page.chosen);
    page.setShapes(one ? together : separate);
    if (member) page.choose(EU);
  }

  function tell(chosen: Story | null): void {
    story = chosen;
    if (chosen !== null) {
      product = PRODUCTS.find(({ id }) => id === chosen.product) ?? product;
      year = chosen.year;
      slider.set(year);
      off = chosen.off;
      setAsOne(true);
      page.choose(chosen.chosen);
    }
    page.changed();
  }

  const productTitle = document.createElement("h2");
  const productChips = PRODUCTS.map((each) => chip("", () => change(() => (product = each))));
  const productRow = document.createElement("div");
  productRow.className = "chips";
  productRow.append(...productChips);
  const productAbout = document.createElement("p");
  const slider = new Slider({
    steps: data.years,
    start: year,
    text: String,
    label: (lang) => say(lang, "year"),
    playEvery: 900,
    // A story about change over time is still true while the years play.
    onChange: (step) => {
      year = step;
      page.changed();
    },
  });
  const offLabel = document.createElement("label");
  offLabel.className = "field";
  const offCaption = document.createElement("span");
  const offSelect = document.createElement("select");
  offSelect.addEventListener("change", () => setOff(offSelect.value || null));
  offLabel.append(offCaption, offSelect);
  const euChip = chip("", () => change(() => setAsOne(!asOne)));
  const total = document.createElement("p");
  total.className = "supplier-summary";
  total.setAttribute("aria-live", "polite");
  const storyLabel = document.createElement("label");
  storyLabel.className = "field";
  const storyCaption = document.createElement("span");
  const storySelect = document.createElement("select");
  storySelect.addEventListener("change", () => tell(STORIES.find(({ id }) => id === storySelect.value) ?? null));
  storyLabel.append(storyCaption, storySelect);
  const storyText = document.createElement("p");
  storyText.className = "supplier-story";

  function showControls(lang: Language, now: Market): void {
    productTitle.textContent = say(lang, "product");
    productChips.forEach((button, index) => {
      const each = PRODUCTS[index] as Product;
      button.textContent = each.name[lang];
      button.setAttribute("aria-pressed", String(each === product));
    });
    productAbout.textContent = product.about[lang];
    slider.show(lang);
    offCaption.textContent = say(lang, "switch_off");
    const sellers = now.largestSellers(12);
    if (off !== null && !sellers.includes(off)) sellers.push(off);
    offSelect.replaceChildren(new Option(say(lang, "nobody"), ""), ...sellers.map((code) => new Option(plainName(code, lang), code)));
    offSelect.value = off ?? "";
    euChip.textContent = say(lang, "eu_as_one");
    euChip.setAttribute("aria-pressed", String(asOne));
    total.textContent = summary(lang, now, off, (code) => withArticle(code, lang, plainName(code, lang)));
    storyCaption.textContent = say(lang, "stories");
    storySelect.replaceChildren(new Option("–", ""), ...STORIES.map(({ id, title }) => new Option(title[lang], id)));
    storySelect.value = story?.id ?? "";
    storyText.hidden = story === null;
    storyText.textContent = story?.text(lang, (of, during) => market(of, during, true)) ?? "";
  }

  function legend(lang: Language, theme: Theme, now: Market, shown: string | null): string {
    const hatched: KeyEntry = { label: say(lang, "net_seller"), colour: hue(7, theme), hatched: true };
    const format = (share: number): string => formatShare(lang, share);
    if (off !== null) {
      const marked = shown !== null && now.judged(shown) && !isPartOf(shown, off) ? now.lost(shown, off) : null;
      return (
        barLegend(lang, { title: say(lang, "lost"), scale: oneSided([0, 1], theme), low: 0, high: 1, ticks: [0.5], format, marked, noData: false }) +
        keyLegend("", [{ label: `${say(lang, "switched_off")}: ${plainName(off, lang)}`, colour: switchedOff(theme) }, hatched]) +
        noAnswer(lang)
      );
    }
    const biggest = shown !== null && now.judged(shown) ? now.biggest(shown) : null;
    const tint = hueOf(biggest?.seller ?? "CHN", product.third);
    return (
      keyLegend(say(lang, "biggest_supplier"), [
        { label: plainName("CHN", lang), colour: hue(0, theme) },
        { label: asOne ? plainName(EU, lang) : say(lang, "an_eu_country"), colour: hue(1, theme) },
        { label: plainName(product.third, lang), colour: hue(2, theme) },
        { label: say(lang, "another"), colour: hue(7, theme) },
      ]) +
      barLegend(lang, { title: say(lang, "strength"), scale: (share) => supplierColour(tint, share, theme), low: PALEST, high: 1, ticks: [0.6], format, marked: biggest?.share ?? null, noData: false }) +
      keyLegend("", [hatched]) +
      noAnswer(lang)
    );
  }
  const noAnswer = (lang: Language): string => `<p class="legend-nodata supplier-nodata">${say(lang, "no_answer")}</p>`;

  function card(lang: Language, theme: Theme, now: Market, code: string): [string, string[]] {
    const heading = `<h2 class="card-name">${page.name(code)}</h2>`;
    if (off !== null && isPartOf(code, off)) return [`${heading}<p class="card-hint">${say(lang, "is_off")}</p>`, []];
    const suppliers = now.suppliers(code);
    const first = suppliers[0];
    if (first === undefined) return [`${heading}<p class="card-hint">${say(lang, "no_data", { year })}</p>`, []];
    const bought = now.purchases.get(code) ?? 0;
    const lines: string[] = [];
    if (!now.judged(code)) return [`${heading}<p class="card-hint">${say(lang, "too_little", { year })}</p>`, []];
    if (now.netSeller(code)) lines.push(say(lang, "note_net_seller"));
    if (isSilent(data, product.id, year, code)) lines.push(say(lang, "note_silent", { year }));

    const seller = off ?? first.seller;
    const share = off === null ? first.share : now.lost(code, off);
    const label = off === null ? say(lang, "from", { name: escapeHtml(plainName(seller, lang)) }) : say(lang, "would_stop");
    const top = suppliers.slice(0, 5);
    if (code === "TWN" || seller === "TWN" || top.some((each) => each.seller === "TWN")) lines.push(say(lang, "note_taiwan"));
    const row = (name: string, value: number, part: number, button: string): string =>
      `<tr><th scope="row">${escapeHtml(name)}</th><td title="${money(lang, value)}">${formatShare(lang, part)}</td><td>${button}</td></tr>`;
    const rest = suppliers.slice(5).reduce((sum, each) => sum + each.value, 0);
    const rows = top.map((each) => {
      const name = plainName(each.seller, lang);
      const pressed = off !== null && isPartOf(each.seller, off);
      const button =
        each.seller === ELSEWHERE
          ? ""
          : `<button type="button" class="supplier-off" data-off="${escapeHtml(each.seller)}" aria-pressed="${pressed}" aria-label="${escapeHtml(`${say(lang, "off_button")}: ${name}`)}">${say(lang, "off_button")}</button>`;
      return row(name, each.value, each.share, button);
    });
    if (rest > 0) rows.push(row(say(lang, "others"), rest, rest / bought, ""));
    const history = data.years.map((during) => {
      const then = market(product.id, during, asOne);
      return { year: during, share: then.judged(code) ? then.lost(code, seller) : null };
    });
    return [
      `${heading}
      <p class="card-value">${formatShare(lang, share)}<span class="supplier-from">${label}</span></p>
      <p class="card-money">${say(lang, "imports", { year, money: money(lang, bought) })}</p>
      <h3>${escapeHtml(say(lang, "over_time", { name: plainName(seller, lang) }))}</h3>
      ${trend(history, year, off === null ? hue(hueOf(seller, product.third), theme) : oneSided([0, 1], theme)(0.8), lang)}
      <h3>${say(lang, "suppliers")}</h3>
      <table class="supplier-table"><tbody>${rows.join("")}</tbody></table>`,
      lines,
    ];
  }

  const page: Page = new Page({
    title: UI.title,
    intro: UI.intro,
    home: { lon: 11, lat: 15, zoom: 1 },
    about,
    settings: () => ({ p: product.id, y: String(year), eu: asOne ? "" : "0", off: off ?? "", s: story?.id ?? "" }),
    table: (lang) => {
      const now = market(product.id, year, asOne);
      return {
        file: `${product.id}-${year}.csv`,
        rows: [
          ["code", "country", "imports_thousand_usd", "biggest_supplier", "biggest_supplier_share", "sells_more_than_it_buys"],
          ...[...now.purchases.keys()]
            .filter((code) => now.judged(code))
            .sort()
            .map((code) => {
              const biggest = now.biggest(code);
              return [code, plainName(code, lang), now.purchases.get(code) ?? 0, biggest?.seller ?? "", (biggest?.share ?? 0).toFixed(4), now.netSeller(code) ? "yes" : "no"];
            }),
        ],
      };
    },
    render: ({ lang, theme, shown, map }) => {
      const now = market(product.id, year, asOne);
      const lostScale = oneSided([0, 1], theme);
      const fills = new Map<string, Fill>();
      for (const { id } of asOne ? together : separate) {
        const biggest = now.biggest(id);
        if (off !== null && isPartOf(id, off)) fills.set(id, { colour: switchedOff(theme) });
        else if (biggest !== null && now.judged(id)) {
          const colour = off === null ? supplierColour(hueOf(biggest.seller, product.third), biggest.share, theme) : lostScale(now.lost(id, off));
          fills.set(id, { colour, hatched: now.netSeller(id) });
        }
      }
      map.setFills(fills);
      showControls(lang, now);
      page.setLegend(legend(lang, theme, now, shown));
      if (shown === null) page.setCard(`<p class="card-hint">${say(lang, "choose")}</p>`);
      else page.setCard(...card(lang, theme, now, shown));
    },
  });
  page.controls.append(block(storyLabel, storyText), block(productTitle, productRow, productAbout), slider.element, offLabel, euChip, total);
  document.getElementById("app")?.addEventListener("click", (event) => {
    const code = (event.target as HTMLElement).closest<HTMLElement>("[data-off]")?.dataset["off"];
    if (code !== undefined) setOff(off !== null && isPartOf(code, off) ? null : code);
  });
  page.setShapes(asOne ? together : separate);
});
