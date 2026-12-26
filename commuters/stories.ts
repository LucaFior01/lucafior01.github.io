// Places worth a look. The figures come from the 2021 matrix.

import type { Words } from "../website/shared/words";

export interface Story {
  id: string;
  label: Words;
  text: Words;
  /** The slider's step, when it isn't the opening one. */
  threshold?: number;
  /** The town whose card opens. */
  town: string;
  box: [[number, number], [number, number]];
}

export const STORIES: readonly Story[] = [
  {
    id: "milan",
    label: { en: "Milan and Pavia", it: "Milano e Pavia" },
    text: {
      en: "One area reaches into nine provinces. Pavia and the towns around it are in it because 26% of their commuters work in Milan's area. Move the slider to 30% and Pavia stands on its own.",
      it: "Un'area sola tocca nove province. Pavia e i comuni intorno ne fanno parte perché il 26% dei loro pendolari lavora nell'area di Milano. Sposta il cursore al 30% e Pavia sta da sola.",
    },
    town: "018110",
    box: [[8.4, 44.75], [10.0, 46.0]],
  },
  {
    id: "vercelli",
    label: { en: "Vercelli on its own", it: "Vercelli da sola" },
    text: {
      en: "Vercelli's commuters who leave are split: 7% go to Turin's area and 6% to Novara's. Neither draws enough, so it keeps its own area at every step of the slider.",
      it: "I pendolari di Vercelli che escono si dividono: il 7% va nell'area di Torino e il 6% in quella di Novara. Nessuna attira abbastanza, quindi Vercelli resta un'area a sé a ogni passo del cursore.",
    },
    town: "002158",
    box: [[7.5, 44.95], [9.0, 45.95]],
  },
  {
    id: "florence",
    label: { en: "Prato and Florence", it: "Prato e Firenze" },
    text: {
      en: "One commuter in five from Prato's area works in Florence's. At 20% that is just short, and Prato stands alone. At 15%, shown here, Prato joins Florence, and Pistoia too.",
      it: "Un pendolare su cinque dell'area di Prato lavora in quella di Firenze. Al 20% manca poco, e Prato sta da sola. Al 15%, come qui, Prato si unisce a Firenze, e anche Pistoia.",
    },
    threshold: 0.15,
    town: "100005",
    box: [[10.5, 43.4], [11.9, 44.25]],
  },
  {
    id: "tronto",
    label: { en: "Across the Tronto", it: "Oltre il Tronto" },
    text: {
      en: "The river Tronto divides Marche from Abruzzo, but not their commuters. In the area of San Benedetto del Tronto, 44% of commuters live on the Abruzzo side.",
      it: "Il fiume Tronto divide le Marche dall'Abruzzo, ma non i pendolari. Nell'area di San Benedetto del Tronto il 44% dei pendolari vive sul lato abruzzese.",
    },
    town: "044066",
    box: [[13.2, 42.55], [14.3, 43.2]],
  },
  {
    id: "latina",
    label: { en: "South of Rome", it: "A sud di Roma" },
    text: {
      en: "Anzio, Velletri and Pomezia are with Rome at every step. Latina joins them only at 20%, shown here: one commuter in five from its area works in Rome's.",
      it: "Anzio, Velletri e Pomezia stanno con Roma a ogni passo. Latina si unisce solo al 20%, come qui: un pendolare su cinque della sua area lavora in quella di Roma.",
    },
    threshold: 0.2,
    town: "059011",
    box: [[12.1, 41.1], [13.5, 42.1]],
  },
];
