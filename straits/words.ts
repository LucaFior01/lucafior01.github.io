// Every text of this map, in both languages.

import type { Words } from "../website/shared/words";

export const TITLE: Words = { en: "If the straits close", it: "Se gli stretti chiudono" };
export const INTRO: Words = {
  en: "Close a passage and see whose trade takes the long way round, and whose has no way out.",
  it: "Chiudi un passaggio e guarda chi deve fare il giro lungo, e chi resta senza via d'uscita.",
};

export const PASSAGES: Record<string, Words> = {
  suez: { en: "Suez", it: "Suez" },
  "bab-el-mandeb": { en: "Bab el-Mandeb", it: "Bab el-Mandeb" },
  hormuz: { en: "Hormuz", it: "Hormuz" },
  malacca: { en: "Malacca", it: "Malacca" },
  sunda: { en: "Sunda", it: "Sonda" },
  lombok: { en: "Lombok", it: "Lombok" },
  panama: { en: "Panama", it: "Panama" },
  gibraltar: { en: "Gibraltar", it: "Gibilterra" },
  turkish: { en: "Turkish straits", it: "Stretti turchi" },
  danish: { en: "Danish straits", it: "Stretti danesi" },
  taiwan: { en: "Taiwan Strait", it: "Stretto di Taiwan" },
  dover: { en: "Dover", it: "Dover" },
};

export interface Story {
  closed: string[];
  name: Words;
  text: Words;
}

export const STORIES: Story[] = [
  {
    closed: ["suez", "bab-el-mandeb"],
    name: { en: "Red Sea", it: "Mar Rosso" },
    text: {
      en: "Ships between Europe and Asia go round Africa. Ports inside the Red Sea, such as Jeddah, Aqaba and Port Sudan, have no way out.",
      it: "Le navi tra Europa e Asia girano intorno all'Africa. I porti dentro il Mar Rosso, come Gedda, Aqaba e Port Sudan, restano senza via d'uscita.",
    },
  },
  {
    closed: ["hormuz"],
    name: { en: "Persian Gulf", it: "Golfo Persico" },
    text: {
      en: "There is no way round Hormuz. Ports inside the Gulf are cut off, and so is what the rest of the world buys there.",
      it: "Hormuz non si può aggirare. I porti dentro il Golfo restano isolati, e con loro ciò che il resto del mondo compra lì.",
    },
  },
  {
    closed: ["malacca"],
    name: { en: "Malacca", it: "Malacca" },
    text: {
      en: "The busiest strait here has a neighbour: going through Sunda takes ships about two days more.",
      it: "Lo stretto più trafficato ha un vicino: passando da Sonda le navi impiegano circa due giorni in più.",
    },
  },
  {
    closed: ["malacca", "sunda", "lombok"],
    name: { en: "Indonesia's straits", it: "Stretti indonesiani" },
    text: {
      en: "With Malacca, Sunda and Lombok closed, ships look for the next gap between the islands, farther east.",
      it: "Con Malacca, Sonda e Lombok chiusi, le navi cercano il varco successivo tra le isole, più a est.",
    },
  },
];

export const HORMUZ_NOW: Words = {
  en: "This one is real. Hormuz has been mostly shut since 28 February 2026. The map uses trade in 2024, before that. Pipelines carry part of Saudi and Emirati oil around the strait, which is not counted here.",
  it: "Questo è un caso reale. Hormuz è quasi del tutto chiuso dal 28 febbraio 2026. La mappa usa il commercio del 2024, prima della chiusura. Una parte del petrolio saudita ed emiratino aggira lo stretto con gli oleodotti, e qui non è contata.",
};

const TEXT = {
  stories: { en: "Try", it: "Prova" },
  passages: { en: "Closed passages", it: "Passaggi chiusi" },
  reopen: { en: "Reopen all", it: "Riapri tutto" },
  working: { en: "Finding new routes…", it: "Cerco nuove rotte…" },
  nothing: { en: "Every passage is open. Close one here or on the map.", it: "Tutti i passaggi sono aperti. Chiudine uno qui o sulla mappa." },
  world_detoured: { en: "{share} of the world's trade by sea takes a longer way.", it: "Il {share} del commercio mondiale via mare fa un giro più lungo." },
  world_cut: { en: "{share} of the world's trade by sea has no way left.", it: "Il {share} del commercio mondiale via mare resta senza rotta." },
  world_cut_too: { en: "{share} has no way left.", it: "Il {share} resta senza rotta." },
  legend: { en: "How much longer the average sea route gets", it: "Di quanto si allunga la rotta media via mare" },
  or_more: { en: "or more", it: "o più" },
  some_cut: { en: "10% to 50% of sea trade cut off", it: "Dal 10% al 50% del commercio via mare isolato" },
  most_cut: { en: "Over half of sea trade cut off", it: "Oltre metà del commercio via mare isolato" },
  longer: { en: "longer average sea route", it: "rotta media via mare più lunga" },
  cut_off: { en: "of sea trade cut off", it: "del commercio via mare isolato" },
  short_cut: { en: "{share} cut off", it: "{share} isolato" },
  way: { en: "Average route", it: "Rotta media" },
  extra: { en: "Extra time at sea", it: "Tempo in più in mare" },
  days: { en: "{n} days", it: "{n} giorni" },
  detoured: { en: "Trade that takes a detour", it: "Commercio che fa un giro" },
  cut: { en: "Trade cut off", it: "Commercio isolato" },
  value: { en: "Trade by sea, 2024", it: "Commercio via mare, 2024" },
  billion: { en: "${n} bn", it: "{n} mld $" },
  partners: { en: "Trade hit hardest: choose a route", it: "Commercio più colpito: scegli una rotta" },
  partners_open: { en: "Main partners by sea: choose a route", it: "Principali partner via mare: scegli una rotta" },
  no_route: { en: "no route", it: "nessuna rotta" },
  part_no_route: { en: "{share} has no route", it: "{share} senza rotta" },
  days_short: { en: "+{n} days", it: "+{n} giorni" },
  unchanged: { en: "same", it: "uguale" },
  before: { en: "Usual route", it: "Rotta abituale" },
  now: { en: "New route", it: "Nuova rotta" },
  hardest: { en: "Hit hardest", it: "I più colpiti" },
  hardest_note: { en: "Among countries with at least $10 bn of trade by sea.", it: "Tra i paesi con almeno 10 miliardi di dollari di commercio via mare." },
  pick: { en: "Choose a country on the map to see its routes.", it: "Scegli un paese sulla mappa per vedere le sue rotte." },
  gateway: {
    en: "This country has no coast. We assume it ships through {place}.",
    it: "Questo paese non ha coste. Assumiamo che spedisca attraverso i porti di questo paese: {place}.",
  },
  taiwan: {
    en: "The trade data has no Taiwan by name. We use its entry “Other Asia, not elsewhere specified”.",
    it: "I dati sul commercio non nominano Taiwan. Usiamo la voce «Altri paesi asiatici, non specificati altrove».",
  },
} satisfies Record<string, Words>;

export type TextKey = keyof typeof TEXT;

/** A text with {placeholders} filled in. */
export function text(lang: keyof Words, key: TextKey, values: Record<string, string> = {}): string {
  return TEXT[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
}
