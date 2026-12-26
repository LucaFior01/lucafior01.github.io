// Places worth a look. The times are those of data/, and a test compares them.

import type { Box } from "../website/shared/projection";
import type { Words } from "../website/shared/words";

export interface Story {
  id: string;
  label: Words;
  text: Words;
  /** The town where the journeys start, and the one whose card opens. */
  start: string;
  town: string;
  box: Box;
  /** Every journey the text gives a time for: from, to, minutes. */
  facts: readonly (readonly [string, string, number])[];
}

const ROME = "058091";
const MILAN = "015146";
const AQUILA = "066049";
const ANCONA = "042002";
const BARI = "072006";
const NAPLES = "063049";
const PALERMO = "082053";
const TRAPANI = "081021";
const RAGUSA = "088009";
const CATANIA = "087015";
const PERUGIA = "054039";
const RIMINI = "099014";
const ASCOLI = "044007";
const CAGLIARI = "092009";
const SASSARI = "090064";
const NUORO = "091051";

export const STORIES: readonly Story[] = [
  {
    id: "aquila",
    label: { en: "L'Aquila, further than Milan", it: "L'Aquila, più lontana di Milano" },
    text: {
      en: "From Rome, L'Aquila is 88 km away and takes 3 h 35 min, with two changes. Milan is 479 km away and takes 2 h 59 min. Press “Stretch by time” to see them trade places.",
      it: "Da Roma, L'Aquila dista 88 km e richiede 3 h 35 min, con due cambi. Milano dista 479 km e richiede 2 h 59 min. Premi «Deforma in base al tempo» per vederle scambiarsi di posto.",
    },
    start: ROME,
    town: AQUILA,
    box: [[8.2, 41.2], [14.6, 46.2]],
    facts: [[ROME, AQUILA, 215], [ROME, MILAN, 179]],
  },
  {
    id: "adriatic",
    label: { en: "The Adriatic side", it: "Il lato adriatico" },
    text: {
      en: "From Ancona, Bari takes 3 h 46 min and Rome 3 h 30 min, though Bari is almost twice as far. A line runs straight down the Adriatic coast. No fast line crosses the mountains to the Tyrrhenian side, where Naples and Rome are 1 h 8 min apart.",
      it: "Da Ancona, Bari richiede 3 h 46 min e Roma 3 h 30 min, anche se Bari è quasi due volte più lontana. Una linea scende dritta lungo l'Adriatico. Nessuna linea veloce attraversa i monti verso il lato tirrenico, dove Napoli e Roma distano 1 h 8 min.",
    },
    start: ANCONA,
    town: BARI,
    box: [[11.5, 40.5], [17.6, 44.3]],
    facts: [[ANCONA, BARI, 226], [ANCONA, ROME, 210], [NAPLES, ROME, 68]],
  },
  {
    id: "apennines",
    label: { en: "Crossing the Apennines", it: "Attraverso gli Appennini" },
    text: {
      en: "L'Aquila and Ascoli Piceno are 58 km apart, on two sides of the same mountains. The train goes round by Pescara and takes 4 h 35 min. Milan to Naples takes 4 h 29 min. Perugia to Rimini, 108 km, goes through Bologna and takes 3 h 47 min.",
      it: "L'Aquila e Ascoli Piceno distano 58 km, ai due lati degli stessi monti. Il treno fa il giro da Pescara e impiega 4 h 35 min. Da Milano a Napoli ci vogliono 4 h 29 min. Da Perugia a Rimini, 108 km, si passa per Bologna: 3 h 47 min.",
    },
    start: AQUILA,
    town: ASCOLI,
    box: [[11.6, 41.4], [14.8, 44.4]],
    facts: [[AQUILA, ASCOLI, 275], [PERUGIA, RIMINI, 227], [MILAN, NAPLES, 269]],
  },
  {
    id: "sicily",
    label: { en: "Sicily", it: "Sicilia" },
    text: {
      en: "From Palermo, Trapani is 75 km away and takes 4 h 22 min. Catania, over twice as far, takes 2 h 57 min. Crossing the island from Trapani to Ragusa takes 10 h 4 min.",
      it: "Da Palermo, Trapani dista 75 km e richiede 4 h 22 min. Catania, più di due volte più lontana, 2 h 57 min. Attraversare l'isola da Trapani a Ragusa richiede 10 h 4 min.",
    },
    start: PALERMO,
    town: TRAPANI,
    box: [[12.2, 36.5], [15.9, 38.4]],
    facts: [[PALERMO, TRAPANI, 262], [PALERMO, CATANIA, 177], [TRAPANI, RAGUSA, 604]],
  },
  {
    id: "sardinia",
    label: { en: "Sardinia, a world apart", it: "Sardegna, un mondo a parte" },
    text: {
      en: "No train leaves the island, and ferries are not counted, so the rest of Italy is grey. From Cagliari, Sassari takes 2 h 43 min. Nuoro is closer, but takes 4 h 4 min with a change to the narrow-gauge line.",
      it: "Nessun treno lascia l'isola e i traghetti non contano, quindi il resto d'Italia è grigio. Da Cagliari, Sassari richiede 2 h 43 min. Nuoro è più vicina, ma richiede 4 h 4 min, con un cambio sulla linea a scartamento ridotto.",
    },
    start: CAGLIARI,
    town: NUORO,
    box: [[7.6, 38.7], [10.6, 41.4]],
    facts: [[CAGLIARI, NUORO, 244], [CAGLIARI, SASSARI, 163]],
  },
];
