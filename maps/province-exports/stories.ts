// Places worth a look. The figures are those of data/exports.json.

import type { Words } from "../../shared/words";
import type { Mode } from "./main";

export interface Story {
  id: string;
  label: Words;
  text: Words;
  /** The province whose card opens. */
  province: string;
  year: number;
  mode: Mode;
}

export const STORIES: readonly Story[] = [
  {
    id: "florence",
    label: { en: "Florence: cloth to medicines", it: "Firenze: dai tessuti ai medicinali" },
    text: {
      en: "In 1995 the province's biggest export was fabrics, 11%. For most of the next 28 years it was leather goods. In 2025 medicines make up 56%, up from 33% a year earlier.",
      it: "Nel 1995 il primo prodotto della provincia erano i tessuti, l'11%. Per gran parte dei 28 anni seguenti è stata la pelletteria. Nel 2025 i medicinali sono il 56%, contro il 33% di un anno prima.",
    },
    province: "048",
    year: 2025,
    mode: "biggest",
  },
  {
    id: "prato",
    label: { en: "Prato: fabric to clothes", it: "Prato: dai tessuti ai vestiti" },
    text: {
      en: "Fabrics were 55% of Prato's exports in 1995 and are 20% now. Clothes have come first since 2018, with 31% in 2025.",
      it: "I tessuti erano il 55% dell'export di Prato nel 1995 e oggi sono il 20%. Dal 2018 al primo posto c'è l'abbigliamento, con il 31% nel 2025.",
    },
    province: "100",
    year: 2025,
    mode: "biggest",
  },
  {
    id: "one-product",
    label: { en: "Provinces with one product", it: "Province con un solo prodotto" },
    text: {
      en: "In 18 provinces one product is more than half of exports. Belluno sells mostly glasses (72%), Syracuse refined oil (90%), Latina medicines (80%). In 45 others nothing reaches 20%.",
      it: "In 18 province un solo prodotto supera la metà dell'export. Belluno vende soprattutto occhiali (72%), Siracusa petrolio raffinato (90%), Latina medicinali (80%). In altre 45 nulla arriva al 20%.",
    },
    province: "025",
    year: 2025,
    mode: "biggest",
  },
  {
    id: "medicines",
    label: { en: "Where medicines leave from", it: "Da dove partono i medicinali" },
    text: {
      en: "In 1995 Milan, then with Monza, sold 28% of Italy's medicines abroad. Now the two together sell 11%. Florence leads in 2025 with 28%, ahead of Latina, Naples and Frosinone.",
      it: "Nel 1995 Milano, allora con Monza, vendeva il 28% dei medicinali italiani esportati. Ora le due insieme ne vendono l'11%. Nel 2025 è prima Firenze con il 28%, davanti a Latina, Napoli e Frosinone.",
    },
    province: "048",
    year: 2025,
    mode: "CF212",
  },
];
