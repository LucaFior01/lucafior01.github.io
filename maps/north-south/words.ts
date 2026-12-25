// This map's own words. The shared ones are in shared/words.ts.

import type { Language, Words } from "../../shared/words";
import type { Area } from "./data";

export const TITLE: Words = { en: "North and South since 1871", it: "Nord e Sud dal 1871" };
export const INTRO: Words = {
  en: "GDP per person in Italy's regions, compared with the Italian average. Move the years to see the gap open.",
  it: "Il Pil per abitante delle regioni italiane, rispetto alla media nazionale. Sposta gli anni per vedere il divario aprirsi.",
};
export const AREA_NAMES: Record<Area, Words> = {
  NW: { en: "North-West", it: "Nord-Ovest" },
  NEC: { en: "North-East and Centre", it: "Nord-Est e Centro" },
  S: { en: "South and islands", it: "Sud e isole" },
};
/** English names of regions; the outlines carry the Italian ones. */
export const REGION_NAMES: Record<string, Words> = {
  "01": { en: "Piedmont", it: "Piemonte" },
  "02": { en: "Aosta Valley", it: "Valle d'Aosta" },
  "03": { en: "Lombardy", it: "Lombardia" },
  "04": { en: "Trentino-Alto Adige", it: "Trentino-Alto Adige" },
  "09": { en: "Tuscany", it: "Toscana" },
  "16": { en: "Apulia", it: "Puglia" },
  "19": { en: "Sicily", it: "Sicilia" },
  "20": { en: "Sardinia", it: "Sardegna" },
};

const TEXT = {
  year: { en: "Year", it: "Anno" },
  level: { en: "Against Italy", it: "Rispetto all'Italia" },
  change: { en: "Change since", it: "Variazione dal" },
  base: { en: "Starting year", it: "Anno di partenza" },
  stories: { en: "Moments to look at", it: "Momenti da guardare" },
  legend_level: { en: "GDP per person, Italy = 100 ({year})", it: "Pil per abitante, Italia = 100 ({year})" },
  legend_change: { en: "Points gained or lost, {base} to {year}", it: "Punti guadagnati o persi, {base}–{year}" },
  poorer: { en: "Below average", it: "Sotto la media" },
  richer: { en: "Above average", it: "Sopra la media" },
  lost: { en: "Lost ground", it: "Ha perso terreno" },
  gained: { en: "Gained ground", it: "Ha guadagnato terreno" },
  key_late: { en: "Not yet, or not wholly, in Italy", it: "Non ancora, o non del tutto, in Italia" },
  hint: { en: "Choose a region to see its line on the chart.", it: "Scegli una regione per vedere la sua linea nel grafico." },
  highest: { en: "Highest", it: "Più alta" },
  lowest: { en: "Lowest", it: "Più bassa" },
  gained_most: { en: "Gained most", it: "Ha guadagnato di più" },
  lost_most: { en: "Lost most", it: "Ha perso di più" },
  italy_100: { en: "Italy = 100", it: "Italia = 100" },
  rank: { en: "Rank among the 20 regions", it: "Posizione tra le 20 regioni" },
  since: { en: "Since {year}, in points", it: "Dal {year}, in punti" },
  points: { en: "points since {year}", it: "punti dal {year}" },
  chart: { en: "{area}: {from} in {first}, {to} in {last}", it: "{area}: {from} nel {first}, {to} nel {last}" },
  chart_note: { en: "Shaded: Eurostat, year by year.", it: "Sfondo grigio: Eurostat, anno per anno." },
  note_disputed: {
    en: "The first decades are disputed. Two other historians, Daniele and Malanima, find a smaller gap: about 10% at most when Italy was united.",
    it: "I primi decenni sono discussi. Altri due storici, Daniele e Malanima, trovano un divario minore: al massimo il 10% circa al momento dell'Unità.",
  },
  note_thin: {
    en: "The estimate for this year rests on less detail than those for 1891, 1911, 1938 and 1951.",
    it: "La stima di quest'anno si basa su meno dettagli di quelle del 1891, 1911, 1938 e 1951.",
  },
  note_late: {
    en: "This region was not yet, or not wholly, part of Italy. The figure is for today's borders.",
    it: "Questa regione non faceva ancora parte dell'Italia, o non del tutto. La cifra è ai confini di oggi.",
  },
  note_eurostat: {
    en: "This year comes from Eurostat, the others from Felice. The two differ even for the same year, so a step between them is not a real change.",
    it: "Quest'anno viene da Eurostat, gli altri da Felice. Le due fonti differiscono anche per lo stesso anno: un salto tra l'una e l'altra non è una variazione reale.",
  },
  note_base: {
    en: "Eurostat's figures are compared with its own for {base}, not with the starting year you chose.",
    it: "I dati Eurostat sono confrontati con quelli Eurostat del {base}, non con l'anno di partenza scelto.",
  },
} satisfies Record<string, Words>;

export function say(lang: Language, key: keyof typeof TEXT, values: Record<string, string | number> = {}): string {
  return TEXT[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}
