// Places worth a look. The figures are those of data/exports.json, which names no companies.
// Where a text names one, its source is in README.md and the text says the link is an inference.

import type { Words } from "../website/shared/words";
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
    id: "rome",
    label: { en: "When Rome exported computers", it: "Quando Roma esportava computer" },
    text: {
      en: "In 1995 computers were the province's biggest export: 460 million euros, 19% of Italy's. By 2001 they were down to 37 million. IBM had a computer factory at Santa Palomba, south of the city. According to its unions, in early 1999 it announced it would move production to Ireland. That this explains the fall is my inference: trade figures name no companies.",
      it: "Nel 1995 i computer erano il primo prodotto esportato dalla provincia: 460 milioni di euro, il 19% del totale italiano. Nel 2001 erano scesi a 37 milioni. L'IBM aveva una fabbrica di computer a Santa Palomba, a sud della città. Secondo i sindacati, all'inizio del 1999 annunciò il trasferimento della produzione in Irlanda. Che il calo dipenda da questo è una mia deduzione: i dati non nominano le imprese.",
    },
    province: "058",
    year: 1995,
    mode: "biggest",
  },
  {
    id: "frosinone",
    label: { en: "Frosinone: TV tubes to medicines", it: "Frosinone: dai cinescopi ai medicinali" },
    text: {
      en: "Electronic components were 37% of exports in 1995, and nothing by 2008. Medicines went from 7% to 78% in 2025. The likely reason for the fall is the factory at Anagni, one of the world's big makers of television tubes, undone by flat screens. The figures name no companies.",
      it: "I componenti elettronici erano il 37% dell'export nel 1995 e nulla nel 2008. I medicinali sono passati dal 7% al 78% nel 2025. La causa probabile del crollo è la fabbrica di Anagni, tra i grandi produttori mondiali di cinescopi, messa fuori gioco dagli schermi piatti. I dati non nominano le imprese.",
    },
    province: "060",
    year: 1995,
    mode: "biggest",
  },
  {
    id: "ascoli",
    label: { en: "Ascoli Piceno: one drug", it: "Ascoli Piceno: un solo farmaco" },
    text: {
      en: "Medicines jumped from 1.5 billion euros in 2021 to 9.3 billion in 2022, 89% of exports. By 2025 they were back to 1.2 billion. The likely reason is Paxlovid, the Covid pill that Pfizer made here. The figures name no companies.",
      it: "I medicinali sono balzati da 1,5 miliardi di euro nel 2021 a 9,3 nel 2022, l'89% dell'export. Nel 2025 erano tornati a 1,2 miliardi. La causa probabile è il Paxlovid, la pillola contro il Covid che Pfizer produceva qui. I dati non nominano le imprese.",
    },
    province: "044",
    year: 2022,
    mode: "biggest",
  },
  {
    id: "potenza",
    label: { en: "Potenza: one car factory", it: "Potenza: una fabbrica di auto" },
    text: {
      en: "Cars reached 3.7 billion euros in 2016, 88% of exports. In 2025 they were 382 million. The likely reason is the Stellantis plant at Melfi, once Fiat's: the Bank of Italy says its output fell by 47% in 2025 alone. The figures name no companies.",
      it: "Le auto sono arrivate a 3,7 miliardi di euro nel 2016, l'88% dell'export. Nel 2025 erano 382 milioni. La causa probabile è lo stabilimento Stellantis di Melfi, un tempo Fiat: secondo la Banca d'Italia la sua produzione è calata del 47% nel solo 2025. I dati non nominano le imprese.",
    },
    province: "076",
    year: 2016,
    mode: "biggest",
  },
  {
    id: "matera",
    label: { en: "Matera and Bari: the sofas", it: "Matera e Bari: i divani" },
    text: {
      en: "In 2003 furniture was 68% of Matera's exports and 29% of Bari's. In 2025 it is 12% and 7%. This is the sofa district, which shrank from 514 firms in 2003 to 162 in 2007.",
      it: "Nel 2003 i mobili erano il 68% dell'export di Matera e il 29% di quello di Bari. Nel 2025 sono il 12% e il 7%. È il distretto del divano, sceso da 514 aziende nel 2003 a 162 nel 2007.",
    },
    province: "077",
    year: 2003,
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
