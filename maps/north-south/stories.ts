// Moments worth a look. Figures are filled in from the data: {S 1951} is the
// South and islands in 1951, {15 1871} is Campania in 1871.

import type { Words } from "../../shared/words";
import type { Mode } from "./data";

export interface Story {
  id: string;
  label: Words;
  text: Words;
  year: number;
  mode: Mode;
  base: number;
  region: string | null;
}

export const STORIES: readonly Story[] = [
  {
    id: "1871",
    label: { en: "No clear divide", it: "Un divario ancora incerto" },
    text: {
      en: "In 1871 Campania ({15 1871}) stood above the Italian average and ahead of Veneto ({05 1871}), while Marche ({11 1871}) was behind Sicily ({19 1871}). The large areas were not yet clearly apart.",
      it: "Nel 1871 la Campania ({15 1871}) era sopra la media italiana e davanti al Veneto ({05 1871}), mentre le Marche ({11 1871}) erano dietro la Sicilia ({19 1871}). Le grandi aree non erano ancora ben separate.",
    },
    year: 1871,
    mode: "level",
    base: 1871,
    region: "15",
  },
  {
    id: "gap",
    label: { en: "The gap opens", it: "Il divario si apre" },
    text: {
      en: "Most of the gap opened between 1911 and 1951. The South and islands went from {S 1911} to {S 1951}, the North-West from {NW 1911} to {NW 1951}. By 1951 every southern region was below every other region.",
      it: "Gran parte del divario si aprì tra il 1911 e il 1951. Il Sud e le isole passarono da {S 1911} a {S 1951}, il Nord-Ovest da {NW 1911} a {NW 1951}. Nel 1951 ogni regione del Sud era sotto tutte le altre.",
    },
    year: 1951,
    mode: "change",
    base: 1911,
    region: null,
  },
  {
    id: "catch-up",
    label: { en: "The South catches up", it: "Il Sud recupera" },
    text: {
      en: "In the twenty years after 1951 the South and islands climbed from {S 1951} to {S 1971}. Every southern region gained ground.",
      it: "Nei vent'anni dopo il 1951 il Sud e le isole salirono da {S 1951} a {S 1971}. Tutte le regioni del Sud guadagnarono terreno.",
    },
    year: 1971,
    mode: "change",
    base: 1951,
    region: null,
  },
  {
    id: "stop",
    label: { en: "It stops", it: "Si ferma" },
    text: {
      en: "Between 1971 and 2011 the South and islands slipped from {S 1971} to {S 2011}. The North-East and Centre kept rising, from {NEC 1971} to {NEC 2011}, so three Italies became two.",
      it: "Tra il 1971 e il 2011 il Sud e le isole scesero da {S 1971} a {S 2011}. Il Nord-Est e il Centro continuarono a salire, da {NEC 1971} a {NEC 2011}: da tre Italie a due.",
    },
    year: 2011,
    mode: "change",
    base: 1971,
    region: null,
  },
];
