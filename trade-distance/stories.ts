// Five starting points. Figures in the texts come from the data, so they cannot go stale.

import type { Language, Words } from "../website/shared/words";
import type { Goods } from "./trade";

export interface Story {
  id: string;
  title: Words;
  /** What the map shows when the story opens. */
  country: string;
  partner: string;
  year: number;
  goods: Goods;
  /** `r` gives actual over expected trade between the story's two countries, as text. */
  text: (lang: Language, r: (year: number, goods?: Goods, partner?: string) => string) => string;
}

const link = (href: string, words: string): string => `<a href="${href}" target="_blank" rel="noopener">${words}</a>`;

export const STORIES: readonly Story[] = [
  {
    id: "russia",
    title: { en: "Russia turns east", it: "La Russia si volta a est" },
    country: "RUS",
    partner: "IND",
    year: 2023,
    goods: "all",
    text: (lang, r) =>
      lang === "it"
        ? `Dopo l'invasione dell'Ucraina nel 2022 e le sanzioni, il commercio con la Germania passa da ${r(2021, "all", "DEU")} a ${r(2023, "all", "DEU")} dell'atteso, quello con l'India da ${r(2021)} a ${r(2023)}. Con l'India è quasi tutto petrolio: togli i combustibili e resta ${r(2023, "no_fuel")}. Con la Cina no: resta ${r(2023, "no_fuel", "CHN")}.`
        : `After the invasion of Ukraine in 2022 and the sanctions, trade with Germany goes from ${r(2021, "all", "DEU")} to ${r(2023, "all", "DEU")} of expected, and trade with India from ${r(2021)} to ${r(2023)}. With India it is nearly all oil: leave fuels out and ${r(2023, "no_fuel")} remains. Not so with China: ${r(2023, "no_fuel", "CHN")} remains.`,
  },
  {
    id: "gas",
    title: { en: "Italy and its gas", it: "L'Italia e il suo gas" },
    country: "ITA",
    partner: "DZA",
    year: 2023,
    goods: "all",
    text: (lang, r) =>
      lang === "it"
        ? `I partner più sorprendenti dell'Italia sono fornitori di gas e petrolio: Azerbaigian (${r(2023, "all", "AZE")} dell'atteso), Algeria (${r(2023)}), Libia (${r(2023, "all", "LBY")}). Senza combustibili non c'è più niente di speciale: ${r(2023, "no_fuel", "AZE")}, ${r(2023, "no_fuel")} e ${r(2023, "no_fuel", "LBY")}.`
        : `Italy's most surprising partners supply its gas and oil: Azerbaijan (${r(2023, "all", "AZE")} expected trade), Algeria (${r(2023)}) and Libya (${r(2023, "all", "LBY")}). Without fuels nothing special is left: ${r(2023, "no_fuel", "AZE")}, ${r(2023, "no_fuel")} and ${r(2023, "no_fuel", "LBY")}.`,
  },
  {
    id: "maghreb",
    title: { en: "Neighbours who stopped", it: "Vicini che hanno smesso" },
    country: "MAR",
    partner: "DZA",
    year: 2023,
    goods: "all",
    text: (lang, r) =>
      lang === "it"
        ? `Nel 2021 l'Algeria ha rotto i rapporti con il Marocco e ${link("https://www.cidob.org/en/publications/escalating-rivalry-between-algeria-and-morocco-closes-maghreb-europe-pipeline", "chiuso il gasdotto che lo attraversava")}. Il commercio passa da ${r(2021)} dell'atteso a ${r(2023)}. La distanza non è cambiata.`
        : `In 2021 Algeria broke off relations with Morocco and ${link("https://www.cidob.org/en/publications/escalating-rivalry-between-algeria-and-morocco-closes-maghreb-europe-pipeline", "closed the gas pipeline that crossed it")}. Trade goes from ${r(2021)} of expected to ${r(2023)}. The distance has not changed.`,
  },
  {
    id: "vietnam",
    title: { en: "From embargo to supplier", it: "Dall'embargo alle forniture" },
    country: "VNM",
    partner: "USA",
    year: 2023,
    goods: "all",
    text: (lang, r) =>
      lang === "it"
        ? `Gli Stati Uniti hanno tolto l'embargo al Vietnam nel 1994 e ${link("https://en.wikipedia.org/wiki/United_States%E2%80%93Vietnam_trade_relations", "firmato un accordo commerciale nel 2000")}. Nel 1995 i due paesi scambiavano ${r(1995)} dell'atteso, nel 2005 ${r(2005)}, nel 2023 ${r(2023)}.`
        : `The United States lifted its embargo on Vietnam in 1994 and ${link("https://en.wikipedia.org/wiki/United_States%E2%80%93Vietnam_trade_relations", "signed a trade agreement in 2000")}. In 1995 the two traded ${r(1995)} of what was expected, in 2005 ${r(2005)}, in 2023 ${r(2023)}.`,
  },
  {
    id: "slovenia",
    title: { en: "A trap: just passing through", it: "Una trappola: merci di passaggio" },
    country: "CHE",
    partner: "SVN",
    year: 2023,
    goods: "all",
    text: (lang, r) =>
      lang === "it"
        ? `La Svizzera scambia con la Slovenia ${r(2023)} dell'atteso; nel 2017 era ${r(2017)}. Non è amicizia: in buona parte sono ${link("https://www.swissinfo.ch/eng/business/swiss-pharma-s-big-bet-on-slovenia/49175142", "medicinali che passano da un centro logistico")}. Ogni confine attraversato conta come commercio.`
        : `Switzerland trades ${r(2023)} what is expected with Slovenia; in 2017 it was ${r(2017)}. It isn't friendship: much of it is ${link("https://www.swissinfo.ch/eng/business/swiss-pharma-s-big-bet-on-slovenia/49175142", "medicine passing through a logistics hub")}. Every border crossed counts as trade.`,
  },
];
