// Ready-made views. The numbers come from the data, so the words can't drift away from the map.

import { formatShare, type Language, type Words } from "../website/shared/words";
import { monthly, yearOf, type Arrivals, type Detour, type Monthly } from "./detour";
import { money } from "./words";

/** What a story can look up: the trade of a group of goods (null: all of them), and the two smaller files. */
export interface Facts {
  detour: (group: string | null) => Detour;
  monthly: Monthly;
  arrivals: Arrivals;
}

export interface Story {
  id: string;
  title: Words;
  group: string | null;
  year: number;
  chosen: string;
  /** HTML. */
  text: (lang: Language, facts: Facts) => string;
}

const link = (url: string, text: string): string => `<a href="${url}">${text}</a>`;
const BLOOMBERG = "https://www.bloomberg.com/news/features/2024-10-27/russia-is-getting-nvidia-ai-chips-from-an-indian-pharma-company";
const ARMENIA = "https://armenpress.am/en/article/1251752";

export function arrived(facts: { arrivals: Arrivals }, place: string, year: number): number | null {
  return facts.arrivals.arrived[place]?.[facts.arrivals.years.indexOf(year)] ?? null;
}

export const STORIES: readonly Story[] = [
  {
    id: "kyrgyzstan",
    title: { en: "Kyrgyzstan's sudden appetite", it: "L'appetito improvviso del Kirghizistan" },
    group: null,
    year: 2023,
    chosen: "KGZ",
    text: (lang, facts) => {
      const values = monthly(facts.monthly, "KGZ", null) ?? [];
      const [before, peak, after] = [2021, 2023, 2025].map((year) => money(lang, yearOf(facts.monthly, values, year), "€"));
      const [usual, low] = [2021, 2023].map((year) => formatShare(lang, arrived(facts, "KGZ", year) ?? Number.NaN));
      return lang === "it"
        ? `Nel 2021 l'UE ha venduto al Kirghizistan ${before} di queste merci. Nel 2023 ${peak}, poi ${after} nel 2025. Ma il Kirghizistan ha registrato solo il ${low} di ciò che l'UE dice di avergli venduto nel 2023, contro il ${usual} del 2021. Una parte sembra non essere mai arrivata.`
        : `In 2021 the EU sold Kyrgyzstan ${before} of these goods. In 2023 it was ${peak}, then ${after} in 2025. But Kyrgyzstan recorded only ${low} of what the EU says it sold there in 2023, against ${usual} in 2021. Part of it seems never to have arrived.`;
    },
  },
  {
    id: "hong-kong",
    title: { en: "Hong Kong and the chips", it: "Hong Kong e i chip" },
    group: "1",
    year: 2023,
    chosen: "HKG",
    text: (lang, facts) => {
      const chips = facts.detour("1");
      const [before, after] = [chips.soldBefore("HKG"), chips.sold("HKG", 2023) ?? 0].map((value) => money(lang, value));
      const share = formatShare(lang, chips.shareOfRussia("HKG", 2023));
      return lang === "it"
        ? `Prima della guerra Hong Kong vendeva alla Russia ${before} di chip all'anno. Nel 2023 ${after}: il ${share} di tutti i chip che la Russia risulta comprare. Hong Kong non ne produce quasi, ma ne smista così tanti che questa cifra si perde nel totale. Da dove vengano non si vede.`
        : `Before the war Hong Kong sold Russia ${before} of chips a year. In 2023 it sold ${after}: ${share} of all the chips Russia is recorded as buying. Hong Kong makes hardly any, but handles so many that this amount disappears in the total. Where they came from can't be seen.`;
    },
  },
  {
    id: "india",
    title: { en: "Servers through India", it: "Server attraverso l'India" },
    group: "3A",
    year: 2024,
    chosen: "IND",
    text: (lang, facts) => {
      const servers = (year: number): string => money(lang, facts.detour("3A").goods("IND", year).find(({ code }) => code === "847150")?.sold ?? 0);
      return lang === "it"
        ? `Le vendite indiane di computer e server alla Russia passano da ${servers(2023)} nel 2023 a ${servers(2024)} nel 2024. Un'inchiesta di ${link(BLOOMBERG, "Bloomberg")} ha collegato una parte di queste spedizioni a server con chip avanzati. I dati sul commercio mostrano il salto, non che cosa c'era nelle casse.`
        : `India's sales of computers and servers to Russia go from ${servers(2023)} in 2023 to ${servers(2024)} in 2024. A ${link(BLOOMBERG, "Bloomberg")} investigation linked some of these shipments to servers with advanced chips. Trade figures show the jump, not what was in the crates.`;
    },
  },
  {
    id: "china",
    title: { en: "China fills the gap", it: "La Cina riempie il vuoto" },
    group: "4B",
    year: 2023,
    chosen: "CHN",
    text: (lang, facts) => {
      const tools = facts.detour("4B");
      const [before, after, direct, left] = [tools.soldBefore("CHN"), tools.sold("CHN", 2023) ?? 0, tools.directBefore(), tools.direct(2023)].map((value) => money(lang, value));
      const [then, now] = [2021, 2023].map((year) => formatShare(lang, facts.detour(null).shareOfRussia("CHN", year)));
      return lang === "it"
        ? `Per le macchine utensili quasi non serve un giro. I paesi che sanzionano ne vendevano alla Russia ${direct} all'anno, e nel 2023 ${left}. La Cina è passata da ${before} a ${after}. Su tutte le merci della lista, la sua quota va dal ${then} del 2021 al ${now} del 2023.`
        : `For machine tools a detour is hardly needed. Sanctioning countries used to sell Russia ${direct} a year, and ${left} in 2023. China went from ${before} to ${after}. Across all the goods on the list, its share rose from ${then} in 2021 to ${now} in 2023.`;
    },
  },
  {
    id: "false-alarms",
    title: { en: "Two false alarms", it: "Due falsi allarmi" },
    group: null,
    year: 2023,
    chosen: "KAZ",
    text: (lang, facts) => {
      const bearing = facts.detour("3B").goods("KAZ", 2023).find(({ code }) => code === "848250");
      const [sold, before, bought] = [bearing?.sold, bearing?.soldBefore, bearing?.bought].map((value) => money(lang, value ?? Number.NaN));
      const values = monthly(facts.monthly, "ARM", null) ?? [];
      const july = money(lang, values[facts.monthly.months.indexOf("2026-07")] ?? Number.NaN, "€");
      return lang === "it"
        ? `Il Kazakistan ha venduto alla Russia ${sold} di cuscinetti a rulli cilindrici, ma ne ha comprati solo ${bought} dai paesi che sanzionano, e ne vendeva già ${before} all'anno: sembrano prodotti in casa. In Armenia le vendite dell'UE sono salite a ${july} nel solo luglio 2026, probabilmente per un ${link(ARMENIA, "centro dati per l'intelligenza artificiale")}.`
        : `Kazakhstan sold Russia ${sold} of cylindrical roller bearings, but bought only ${bought} from sanctioning countries, and already sold ${before} a year before: they look home-made. In Armenia, EU sales jumped to ${july} in July 2026 alone, probably for an ${link(ARMENIA, "AI data centre")}.`;
    },
  },
];
