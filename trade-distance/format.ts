// How ratios and dollars are written.

import { formatNumber, type Language } from "../website/shared/words";

/** Actual trade over expected: "4.1×" above 1.5, "85%" below. */
export function formatRatio(lang: Language, ratio: number): string {
  if (ratio >= 99.5) return ">100×";
  if (ratio >= 9.95) return `${formatNumber(lang, ratio)}×`;
  if (ratio >= 1.495) return `${formatNumber(lang, ratio, { digits: 1 })}×`;
  if (ratio > 0 && ratio < 0.01) return "<1%";
  return `${formatNumber(lang, ratio * 100)}%`;
}

/** Billions of dollars, with two significant figures at least. */
export function formatMoney(lang: Language, billions: number): string {
  const [amount, digits, unit] =
    billions >= 10 ? [billions, 0, "bn"] : billions >= 1 ? [billions, 1, "bn"] : [billions * 1000, billions >= 0.01 || billions === 0 ? 0 : 1, "m"];
  const words = lang === "it" ? { bn: "mld", m: "mln" } : { bn: "bn", m: "m" };
  const number = formatNumber(lang, amount as number, { digits: digits as number });
  const word = words[unit as "bn" | "m"];
  return lang === "it" ? `${number} ${word} $` : `$${number}${word}`;
}
