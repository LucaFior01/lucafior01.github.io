// Every text of the map, in both languages.

import type { Language, Words } from "../website/shared/words";

export const TITLE: Words = { en: "Italy by train time", it: "L'Italia in ore di treno" };
export const INTRO: Words = {
  en: "If distance were measured in hours on a train, what would Italy look like?",
  it: "Se la distanza si misurasse in ore di treno, che forma avrebbe l'Italia?",
};

export const TEXT = {
  start: { en: "Start from", it: "Parti da" },
  stretch: { en: "Stretch by time", it: "Deforma in base al tempo" },
  stretch_on: {
    en: "Each station keeps its direction from {start} and moves until its distance stands for the hours it takes. The pale shape is the real Italy.",
    it: "Ogni stazione mantiene la sua direzione da {start} e si sposta finché la distanza corrisponde alle ore di viaggio. La sagoma chiara è l'Italia vera.",
  },
  stories: { en: "Look at", it: "Guarda" },
  legend: { en: "Fastest journey of the day from {start}", it: "Viaggio più veloce del giorno da {start}" },
  or_more: { en: "or more", it: "o più" },
  key_none: { en: "No train gets there", it: "Nessun treno ci arriva" },
  key_missing: { en: "Has a railway, but no timetable file", it: "Ha una ferrovia, ma manca il file degli orari" },
  key_far: { en: "No station within 10 km", it: "Nessuna stazione entro 10 km" },
  from: { en: "From {start}", it: "Da {start}" },
  from_inline: { en: "from {start}", it: "da {start}" },
  hint: { en: "Press a place to see its time. Press more to see them together.", it: "Premi un luogo per vedere quanto ci vuole. Premine altri per vederli insieme." },
  clear: { en: "Clear all", it: "Togli tutti" },
  drop: { en: "Remove {place}", it: "Togli {place}" },
  no_train: { en: "no train", it: "nessun treno" },
  key_circles: { en: "The more people live in a town, the larger its circle. Zoom in and the dots become circles too.", it: "Più abitanti ha un comune, più grande è il suo cerchio. Ingrandendo, anche i puntini diventano cerchi." },
  residents: { en: "Residents", it: "Abitanti" },
  within: { en: "Towns within {hours} hours", it: "Comuni entro {hours} ore" },
  time: { en: "Fastest journey", it: "Viaggio più veloce" },
  changes: { en: "Changes", it: "Cambi" },
  direct: { en: "None", it: "Nessuno" },
  distance: { en: "Straight-line distance", it: "Distanza in linea d'aria" },
  speed: { en: "Speed in a straight line", it: "Velocità in linea d'aria" },
  station: { en: "Station", it: "Stazione" },
  start_here: { en: "Start from here", it: "Parti da qui" },
  is_start: { en: "The journeys start here.", it: "I viaggi partono da qui." },
  loading: { en: "Loading the journeys…", it: "Carico i viaggi…" },
  load_failed: { en: "These journeys could not be loaded.", it: "Non è stato possibile caricare questi viaggi." },
  no_journey: { en: "No train gets here from {start} within 24 hours.", it: "Nessun treno arriva qui da {start} entro 24 ore." },
  same_station: { en: "The nearest station is the one the journeys start from.", it: "La stazione più vicina è quella di partenza." },
  no_station: { en: "No station within 10 km.", it: "Nessuna stazione entro 10 km." },
  no_file: {
    en: "This town has a railway, {line}, but no current timetable file for it was found.",
    it: "Qui passa una ferrovia, {line}, ma non è stato trovato un file aggiornato degli orari.",
  },
  note_bus: { en: "Part of this journey is on a bus that the railway runs in place of a train.", it: "Una parte del viaggio è su un autobus che sostituisce il treno." },
  note_away: {
    en: "The town has no station with timetable data. The time is for the nearest one, {km} km away.",
    it: "Il comune non ha una stazione con orari disponibili. Il tempo è quello della più vicina, a {km} km.",
  },
  note_dots: { en: "Stretched, the map shows stations. {count} that no train reaches are left out.", it: "La mappa deformata mostra le stazioni. Ne mancano {count}, che nessun treno raggiunge." },
} satisfies Record<string, Words>;

export const say = (lang: Language, key: keyof typeof TEXT, values: Record<string, string | number> = {}): string =>
  TEXT[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
