// What the map says, in English and Italian. The numbers in the stories come
// from the data, so the words cannot drift away from the map.

import { formatNumber, formatShare, type Language, type Words } from "../website/shared/words";
import { EU, type Market } from "./market";

export interface Product {
  id: string;
  name: Words;
  /** In the middle of a sentence. */
  within: Words;
  about: Words;
  /** The seller with the third colour, besides China and the EU. */
  third: string;
}

export const PRODUCTS: readonly Product[] = [
  {
    id: "batteries",
    name: { en: "Batteries", it: "Batterie" },
    within: { en: "lithium-ion batteries", it: "batterie al litio" },
    about: { en: "Lithium-ion batteries, for cars, phones and power storage.", it: "Batterie agli ioni di litio, per auto, telefoni e accumulo di energia." },
    third: "USA",
  },
  {
    id: "chips",
    name: { en: "Chips", it: "Chip" },
    within: { en: "chips", it: "chip" },
    about: {
      en: "Processors, memories and other integrated circuits. Trade records miss chips that arrive inside a phone or a server, and don't tell advanced chips from simple ones.",
      it: "Processori, memorie e altri circuiti integrati. I dati sul commercio non vedono i chip che arrivano dentro un telefono o un server, e non distinguono quelli avanzati da quelli semplici.",
    },
    third: "USA",
  },
  {
    id: "machines",
    name: { en: "Chipmaking machines", it: "Macchine per chip" },
    within: { en: "chipmaking machines", it: "macchine per fare chip" },
    about: { en: "Machines that turn silicon wafers into chips.", it: "Macchine che trasformano i dischi di silicio in chip." },
    third: "USA",
  },
  {
    id: "magnets",
    name: { en: "Magnets", it: "Magneti" },
    within: { en: "permanent magnets", it: "magneti permanenti" },
    about: { en: "Permanent metal magnets, for electric motors, wind turbines and headphones.", it: "Magneti permanenti di metallo, per motori elettrici, turbine eoliche e cuffie." },
    third: "USA",
  },
  {
    id: "rare-earths",
    name: { en: "Rare earths", it: "Terre rare" },
    within: { en: "rare earths", it: "terre rare" },
    about: { en: "Metals and compounds of rare earths, the raw material of strong magnets.", it: "Metalli e composti delle terre rare, la materia prima dei magneti più potenti." },
    third: "USA",
  },
  {
    id: "lithium",
    name: { en: "Lithium", it: "Litio" },
    within: { en: "lithium", it: "litio" },
    about: { en: "Lithium carbonate, hydroxide and oxide, ready for making batteries. Ore is not included.", it: "Carbonato, idrossido e ossido di litio, pronti per fare batterie. Il minerale grezzo non è compreso." },
    third: "CHL",
  },
  {
    id: "cobalt",
    name: { en: "Cobalt", it: "Cobalto" },
    within: { en: "cobalt", it: "cobalto" },
    about: { en: "Unwrought cobalt, its oxides and other forms after the mine. Ore is not included.", it: "Cobalto greggio, i suoi ossidi e altre forme dopo la miniera. Il minerale non è compreso." },
    third: "USA",
  },
  {
    id: "graphite",
    name: { en: "Graphite", it: "Grafite" },
    within: { en: "graphite", it: "grafite" },
    about: { en: "Natural graphite in powder or flakes, and artificial graphite.", it: "Grafite naturale in polvere o scaglie, e grafite artificiale." },
    third: "USA",
  },
  {
    id: "magnesium",
    name: { en: "Magnesium", it: "Magnesio" },
    within: { en: "magnesium", it: "magnesio" },
    about: { en: "Unwrought magnesium, used in aluminium alloys and car parts.", it: "Magnesio greggio, usato nelle leghe di alluminio e nei pezzi per auto." },
    third: "USA",
  },
];

/** A name with its article where Italian or English needs one: "the EU", "la Cina". */
const WITH_ARTICLE: Record<string, Words> = {
  EUU: { en: "the EU", it: "l'UE" },
  CHN: { en: "China", it: "la Cina" },
  TWN: { en: "Taiwan", it: "Taiwan" },
};
export const withArticle = (code: string, lang: Language, name: string): string => WITH_ARTICLE[code]?.[lang] ?? name;

export const UI = {
  title: { en: "Relying on one supplier", it: "Dipendere da un solo fornitore" },
  intro: {
    en: "Which country sells you most of your batteries, chips or critical minerals, and what stops if it stops selling?",
    it: "Quale paese ti vende gran parte di batterie, chip o minerali critici, e che cosa si ferma se smette di vendere?",
  },
  product: { en: "Product", it: "Prodotto" },
  year: { en: "Year", it: "Anno" },
  switch_off: { en: "Switch a supplier off", it: "Spegni un fornitore" },
  nobody: { en: "Nobody", it: "Nessuno" },
  eu_as_one: { en: "EU as one buyer", it: "UE come un solo acquirente" },
  stories: { en: "Stories", it: "Storie" },
  eu: { en: "European Union", it: "Unione europea" },
  taiwan: { en: "Taiwan*", it: "Taiwan*" },
  elsewhere: { en: "Elsewhere", it: "Altri luoghi" },
  biggest_supplier: { en: "Biggest supplier", it: "Fornitore principale" },
  an_eu_country: { en: "An EU country", it: "Un paese UE" },
  another: { en: "Another country", it: "Un altro paese" },
  strength: { en: "Its share of imports", it: "La sua quota delle importazioni" },
  net_seller: { en: "Sells more than it buys", it: "Vende più di quanto compra" },
  no_answer: { en: "Under $1 million, or no data", it: "Meno di 1 milione di $, o nessun dato" },
  lost: { en: "Imports lost on the first day", it: "Importazioni perse il primo giorno" },
  switched_off: { en: "Switched off", it: "Spento" },
  choose: { en: "Choose a country to see its suppliers.", it: "Scegli un paese per vedere i suoi fornitori." },
  imports: { en: "Imports in {year}: {money}", it: "Importazioni nel {year}: {money}" },
  from: { en: "from {name}", it: "da: {name}" },
  would_stop: { en: "of imports would stop", it: "delle importazioni si fermerebbe" },
  is_off: { en: "This is the supplier you switched off.", it: "È il fornitore che hai spento." },
  suppliers: { en: "Largest suppliers", it: "Fornitori più grandi" },
  others: { en: "All others", it: "Tutti gli altri" },
  over_time: { en: "Share bought from {name}", it: "Quota comprata da: {name}" },
  off_button: { en: "Switch off", it: "Spegni" },
  too_little: {
    en: "Under $1 million of imports in {year}. That is too little to judge.",
    it: "Meno di 1 milione di dollari di importazioni nel {year}. È troppo poco per giudicare.",
  },
  no_data: { en: "No imports recorded in {year}.", it: "Nessuna importazione registrata nel {year}." },
  note_net_seller: {
    en: "It sells more of this product than it buys. It may still depend on others for some kinds.",
    it: "Vende più di quanto compra di questo prodotto. Può comunque dipendere da altri per alcuni tipi.",
  },
  note_silent: {
    en: "It seems not to have reported its trade in {year}, or only in older customs codes. These figures come from its partners, so what it bought from other countries in the same position is missing.",
    it: "Sembra che non abbia comunicato il suo commercio nel {year}, o solo con codici doganali più vecchi. Le cifre vengono dai suoi partner, quindi manca ciò che ha comprato da altri paesi nella stessa situazione.",
  },
  note_taiwan: {
    en: "* UN trade data doesn't name Taiwan. This is its category \"Other Asia\", which is almost all Taiwan.",
    it: "* I dati ONU sul commercio non nominano Taiwan. Questa è la loro voce \"Altra Asia\", che è quasi tutta Taiwan.",
  },
} satisfies Record<string, Words>;

/** A text of the page, with {placeholders} filled in. */
export function say(lang: Language, key: keyof typeof UI, values: Record<string, string | number> = {}): string {
  return UI[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}

/** Thousands of dollars, as "$1.2 billion". */
export function money(lang: Language, thousands: number): string {
  const big = thousands >= 1e6;
  const value = thousands / (big ? 1e6 : 1e3);
  const number = formatNumber(lang, value, { digits: value < 10 ? 1 : 0 });
  if (lang === "it") return `${number} ${big ? "miliardi" : "milioni"} di $`;
  return `$${number} ${big ? "billion" : "million"}`;
}

/** The sentence under the controls, about the whole map. */
export function summary(lang: Language, market: Market, off: string | null, nameOf: (code: string) => string): string {
  const buyers = market.dependents().filter((buyer) => buyer !== off);
  if (off !== null) {
    const half = buyers.filter((buyer) => market.lost(buyer, off) >= 0.5).length;
    return lang === "it"
      ? `Senza ${nameOf(off)}, ${half} paesi su ${buyers.length} perdono almeno metà delle importazioni.`
      : `Without ${nameOf(off)}, ${half} of ${buyers.length} countries lose at least half of their imports.`;
  }
  const half = buyers.filter((buyer) => (market.biggest(buyer)?.share ?? 0) >= 0.5).length;
  return lang === "it"
    ? `${half} paesi su ${buyers.length} comprano almeno metà da un solo fornitore.`
    : `${half} of ${buyers.length} countries buy at least half from one supplier.`;
}

export interface Story {
  id: string;
  title: Words;
  /** What the map is set to. */
  product: string;
  year: number;
  off: string | null;
  chosen: string | null;
  text: (lang: Language, market: (product: string, year: number) => Market) => string;
}

const pct = (lang: Language, share: number): string => formatShare(lang, share);
/** With the Italian article, which changes before 8 and 11: "il 26%", "l'87%". */
const il = (share: string | undefined): string => (/^(8|11%)/.test(share ?? "") ? `l'${share}` : `il ${share}`);

/** Every story counts the EU as one buyer. */
export const STORIES: readonly Story[] = [
  {
    id: "batteries",
    title: { en: "How Europe's batteries became Chinese", it: "Come le batterie europee sono diventate cinesi" },
    product: "batteries",
    year: 2023,
    off: null,
    chosen: EU,
    text: (lang, market) => {
      const [first, before, after] = [2012, 2017, 2023].map((year) => pct(lang, market("batteries", year).lost(EU, "CHN")));
      const growth = formatNumber(lang, (market("batteries", 2023).purchases.get(EU) ?? 0) / (market("batteries", 2017).purchases.get(EU) ?? 1));
      return lang === "it"
        ? `Nel 2012 la Cina vendeva all'UE ${il(first)} delle batterie che l'UE importava. Nel 2017 era scesa al ${before}, dietro la Corea del Sud. Nel 2023 era ${il(after)}, e in quei sei anni le importazioni erano diventate ${growth} volte più grandi. Fai partire gli anni per vederlo.`
        : `In 2012 China sold the EU ${first} of the batteries it imported. By 2017 it was down to ${before}, behind South Korea. By 2023 it was ${after}, and in those six years imports had grown to ${growth} times as much. Play the years to watch it happen.`;
    },
  },
  {
    id: "magnets",
    title: { en: "Magnets, the quiet dependence", it: "Magneti, la dipendenza silenziosa" },
    product: "magnets",
    year: 2023,
    off: "CHN",
    chosen: null,
    text: (lang, market) => {
      const now = market("magnets", 2023);
      const [eu, usa, japan] = [EU, "USA", "JPN"].map((buyer) => pct(lang, now.lost(buyer, "CHN")));
      return lang === "it"
        ? `È un commercio piccolo, ma quasi tutte le auto elettriche hanno bisogno di questi magneti. Se la Cina smettesse di vendere, l'UE perderebbe ${il(eu)} delle importazioni e gli Stati Uniti ${il(usa)}. Il Giappone, che ne produce, perderebbe ${il(japan)}.`
        : `It is a small trade, but most electric cars need these magnets. If China stopped selling, the EU would lose ${eu} of its imports and the United States ${usa}. Japan, which makes its own, would lose ${japan}.`;
    },
  },
  {
    id: "taiwan",
    title: { en: "Where are Taiwan's chips?", it: "Dove sono i chip di Taiwan?" },
    product: "chips",
    year: 2023,
    off: "TWN",
    chosen: null,
    text: (lang, market) => {
      const now = market("chips", 2023);
      const half = now.dependents().filter((buyer) => now.lost(buyer, "TWN") >= 0.5).length;
      const [world, usa, malaysia] = [now.shareOfSales("TWN"), now.lost("USA", "TWN"), now.lost("USA", "MYS")].map((share) => pct(lang, share));
      const count = half === 0 ? { en: "no country that depends on imports", it: "nessun paese che dipende dalle importazioni" } : { en: `only ${half}`, it: `solo ${half}` };
      return lang === "it"
        ? `Taiwan fa ${il(world)} delle esportazioni mondiali di chip, eppure ${count.it} compra da lì almeno metà dei suoi. Molti chip vengono montati altrove, o arrivano dentro un telefono. Gli Stati Uniti ne comprano più dalla Malesia (${malaysia}) che da Taiwan (${usa}). La dipendenza vera è più grande di quella che si vede qui.`
        : `Taiwan makes ${world} of the world's chip exports, yet ${count.en} buys half of its chips there. Many are packaged elsewhere, or arrive inside a phone. The United States buys more from Malaysia (${malaysia}) than from Taiwan (${usa}). The real dependence is larger than this map can show.`;
    },
  },
  {
    id: "lithium",
    title: { en: "Lithium's trip through China", it: "Il viaggio del litio attraverso la Cina" },
    product: "lithium",
    year: 2023,
    off: null,
    chosen: "CHN",
    text: (lang, market) => {
      const now = market("lithium", 2023);
      const [china, korea, japan] = [now.lost("CHN", "CHL"), now.lost("KOR", "CHN"), now.lost("JPN", "CHN")].map((share) => pct(lang, share));
      return lang === "it"
        ? `La Cina compra dal Cile ${il(china)} del litio che importa. A sua volta vende alla Corea del Sud ${il(korea)} e al Giappone ${il(japan)} del litio che importano, per le loro fabbriche di batterie.`
        : `China buys ${china} of its imported lithium from Chile. In turn it sells South Korea ${korea} and Japan ${japan} of the lithium they import, for their own battery makers.`;
    },
  },
];
