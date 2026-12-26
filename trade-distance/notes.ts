// Warnings about particular figures, shown in the card.

import type { Words } from "../website/shared/words";
import type { Goods, Trade } from "./trade";

const say = (en: string, it: string): Words => ({ en, it });

/** Places where many goods only pass through. */
const HUBS = new Set(["HKG", "SGP", "NLD", "BEL", "ARE", "PAN"]);

const TAIWAN = say(
  "* The source has no Taiwan, only “Other Asia”, which is mostly Taiwan.",
  "* La fonte non ha Taiwan, solo «Altri paesi dell'Asia», che è quasi tutta Taiwan.",
);

/** Shapes that stand for more than today's country in the older years. */
const JOINED: readonly { country: string; until: number; words: Words }[] = [
  { country: "BEL", until: 1998, words: say("Belgium includes Luxembourg until 1998.", "Il Belgio comprende il Lussemburgo fino al 1998.") },
  { country: "ZAF", until: 1999, words: say("South Africa includes Botswana, Eswatini, Lesotho and Namibia until 1999.", "Il Sudafrica comprende Botswana, Eswatini, Lesotho e Namibia fino al 1999.") },
  { country: "SRB", until: 2005, words: say("Serbia includes Montenegro until 2005.", "La Serbia comprende il Montenegro fino al 2005.") },
  { country: "SDN", until: 2011, words: say("Sudan includes South Sudan until 2011.", "Il Sudan comprende il Sud Sudan fino al 2011.") },
];

export interface Context {
  country: string;
  partner: string | null;
  year: number;
  goods: Goods;
  name: (country: string) => string; // safe for HTML
}

export function notesFor(trade: Trade, { country, partner, year, goods, name }: Context): Words[] {
  const both = partner === null ? [country] : [country, partner];
  const notes: Words[] = [];
  const pair = partner === null ? null : trade.pair(country, partner, year, goods);
  if (partner !== null && trade.has(country, year) && trade.has(partner, year) && pair === null) {
    if (both.every((code) => trade.isSilent(code, year))) {
      notes.push(say("Neither country seems to have reported its trade that year.", "Sembra che nessuno dei due paesi abbia comunicato i dati di quell'anno."));
    }
  } else {
    for (const code of both.filter((one) => trade.isSilent(one, year))) {
      notes.push(
        say(
          `${name(code)} does not seem to have reported its trade that year. The figures are its partners' own.`,
          `${name(code)}: sembra che non abbia comunicato i dati di quell'anno. Le cifre sono quelle dei partner.`,
        ),
      );
    }
  }
  if (both.includes("TWN")) notes.push(TAIWAN);
  notes.push(...JOINED.filter((one) => both.includes(one.country) && year <= one.until).map(({ words }) => words));
  if (partner !== null && pair !== null && both.some((code) => HUBS.has(code))) {
    notes.push(say("Part of this trade may be goods only passing through.", "Una parte di queste merci può essere solo di passaggio."));
  }
  return notes;
}
