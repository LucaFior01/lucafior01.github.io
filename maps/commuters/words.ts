// Every text of the map, in both languages.

import type { Language, Words } from "../../shared/words";

export const TITLE: Words = { en: "Italy redrawn by commuters", it: "L'Italia ridisegnata dai pendolari" };
export const INTRO: Words = {
  en: "Forget the provinces. An algorithm groups Italy's towns only by where people travel to work. Which borders appear?",
  it: "Dimentica le province. Un algoritmo raggruppa i comuni solo in base a dove si va a lavorare. Quali confini compaiono?",
};

export const TEXT = {
  areas: { en: "Number of areas", it: "Numero di aree" },
  changes: { en: "What changes", it: "Che cosa cambia" },
  provinces: { en: "Province borders", it: "Confini delle province" },
  istat: { en: "ISTAT's areas", it: "Aree dell'ISTAT" },
  stories: { en: "Look at", it: "Guarda" },
  legend_areas: { en: "Each colour patch is one area", it: "Ogni macchia di colore è un'area" },
  legend_changes: { en: "Towns grouped away from their province", it: "Comuni fuori dalla propria provincia" },
  key_area: { en: "Commuter area (colours only separate neighbours)", it: "Area dei pendolari (i colori separano solo le vicine)" },
  key_moved: { en: "Grouped mostly with another province", it: "Raggruppato soprattutto con un'altra provincia" },
  key_stayed: { en: "With its own province", it: "Con la propria provincia" },
  key_uncertain: { en: "Uncertain: small changes in the data move it", it: "Incerto: piccole variazioni dei dati lo spostano" },
  key_province: { en: "Province border, 2022", it: "Confine di provincia, 2022" },
  key_istat: { en: "ISTAT's commuter areas, 2021", it: "Sistemi locali del lavoro ISTAT, 2021" },
  works: { en: "Where its commuters work", it: "Dove lavorano i suoi pendolari" },
  same_town: { en: "In the same town", it: "Nello stesso comune" },
  elsewhere: { en: "Anywhere else", it: "Altrove" },
  area: { en: "Its commuter area", it: "La sua area" },
  main_town: { en: "Main town", it: "Centro principale" },
  towns: { en: "Towns", it: "Comuni" },
  commuters: { en: "Commuters", it: "Pendolari" },
  inside: { en: "Work inside the area", it: "Lavorano nell'area" },
  main_province: { en: "Mostly in the province of", it: "Soprattutto in provincia di" },
  istat_area: { en: "ISTAT's area", it: "Area dell'ISTAT" },
  hint: { en: "Choose a town to see where its people work.", it: "Scegli un comune per vedere dove lavorano i suoi abitanti." },
  stay_areas: { en: "of commuters work in the area where they live", it: "dei pendolari lavora nell'area in cui vive" },
  stay_provinces: { en: "For the 107 provinces", it: "Per le 107 province" },
  stay_istat: { en: "For ISTAT's 515 areas", it: "Per le 515 aree ISTAT" },
  moved_towns: { en: "Towns grouped with another province", it: "Comuni raggruppati con un'altra provincia" },
  moved_people: { en: "Commuters living there", it: "Pendolari che ci vivono" },
  note_uncertain: {
    en: "This town is close to a tie. In more than one altered run in five it left the main town of its area.",
    it: "Questo comune è quasi in parità. In più di una prova alterata su cinque ha lasciato il centro principale della sua area.",
  },
  note_moved: {
    en: "It belongs to the province of {province}, but is grouped mostly with the province of {other}.",
    it: "È in provincia di {province}, ma è raggruppato soprattutto con la provincia di {other}.",
  },
  note_size: {
    en: "Larger areas always keep more commuters inside. Compare with the provinces only at 107 areas.",
    it: "Le aree più grandi trattengono sempre più pendolari. Il confronto con le province vale solo a 107 aree.",
  },
} satisfies Record<string, Words>;

export const say = (lang: Language, key: keyof typeof TEXT, values: Record<string, string> = {}): string =>
  TEXT[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => values[name] ?? whole);
