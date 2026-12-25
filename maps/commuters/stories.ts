// Places worth a look, all at 107 areas. The figures come from the 2021 matrix.

import type { Words } from "../../shared/words";

export interface Story {
  id: string;
  label: Words;
  text: Words;
  /** The town whose card opens. */
  town: string;
  box: [[number, number], [number, number]];
}

export const STORIES: readonly Story[] = [
  {
    id: "florence",
    label: { en: "Florence and Prato", it: "Firenze e Prato" },
    text: {
      en: "Two provinces become one area, and most of the province of Pistoia joins them. One commuter in five from the province of Prato works in the province of Florence. Pistoia itself is uncertain.",
      it: "Due province diventano un'area sola, e gran parte di quella di Pistoia si unisce. Un pendolare su cinque della provincia di Prato lavora in provincia di Firenze. Pistoia città è incerta.",
    },
    town: "100005",
    box: [[10.6, 43.45], [11.8, 44.25]],
  },
  {
    id: "treviso",
    label: { en: "Treviso in pieces", it: "Treviso a pezzi" },
    text: {
      en: "No province is more divided. The city goes with Venice, the west with Bassano, and Conegliano has an area of its own. Much of it is hatched: here the answer is close to a tie.",
      it: "Nessuna provincia è più divisa. La città va con Venezia, l'ovest con Bassano, e Conegliano ha un'area tutta sua. Molti comuni sono tratteggiati: qui la risposta è quasi in parità.",
    },
    town: "026086",
    box: [[11.6, 45.4], [12.9, 46.15]],
  },
  {
    id: "ferrara",
    label: { en: "Across the Po", it: "Oltre il Po" },
    text: {
      en: "Rovigo is in Veneto and Ferrara in Emilia-Romagna, but the algorithm joins them. The tie is modest: 6% of commuters from the province of Rovigo cross the river to work in Ferrara's.",
      it: "Rovigo è in Veneto e Ferrara in Emilia-Romagna, ma l'algoritmo le unisce. Il legame è modesto: il 6% dei pendolari della provincia di Rovigo passa il fiume per lavorare in quella di Ferrara.",
    },
    town: "029041",
    box: [[11.1, 44.5], [12.6, 45.3]],
  },
  {
    id: "matera",
    label: { en: "Matera and Altamura", it: "Matera e Altamura" },
    text: {
      en: "One area across a regional border: Matera is in Basilicata, Altamura and Gravina in Apulia. All 100 altered runs keep them together.",
      it: "Un'area sola a cavallo di un confine regionale: Matera è in Basilicata, Altamura e Gravina in Puglia. Tutte le 100 prove alterate le tengono insieme.",
    },
    town: "072004",
    box: [[15.9, 40.15], [17.1, 41.1]],
  },
  {
    id: "aosta",
    label: { en: "Aosta and Ivrea", it: "Aosta e Ivrea" },
    text: {
      en: "Aosta Valley joins the area around Ivrea, in Piedmont. The tie is weak: only 2% of the valley's commuters work in the province of Turin. The method tends to pair small neighbours like these.",
      it: "La Valle d'Aosta si unisce alla zona di Ivrea, in Piemonte. Il legame è debole: solo il 2% dei pendolari della valle lavora in provincia di Torino. Il metodo tende ad accoppiare vicini piccoli come questi.",
    },
    town: "007003",
    box: [[6.7, 45.1], [8.2, 46.0]],
  },
  {
    id: "latina",
    label: { en: "South of Rome", it: "A sud di Roma" },
    text: {
      en: "Rome's province loses its southern edge. Velletri, Anzio and Pomezia are grouped with Latina and Aprilia.",
      it: "La provincia di Roma perde il bordo meridionale. Velletri, Anzio e Pomezia finiscono con Latina e Aprilia.",
    },
    town: "058111",
    box: [[12.2, 41.15], [13.4, 42.0]],
  },
];
