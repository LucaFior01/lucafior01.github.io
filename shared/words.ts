// The two languages, the words every map uses, and how numbers are written.

export type Language = "en" | "it";
/** A text in both languages. */
export type Words = Record<Language, string>;

export const COMMON = {
  all_maps: { en: "All maps", it: "Tutte le mappe" },
  about: { en: "About this map", it: "Informazioni" },
  close: { en: "Close", it: "Chiudi" },
  copy_link: { en: "Copy link", it: "Copia il link" },
  copied: { en: "Copied", it: "Copiato" },
  download: { en: "Download (CSV)", it: "Scarica (CSV)" },
  theme: { en: "Theme", it: "Tema" },
  theme_light: { en: "Light", it: "Chiaro" },
  theme_dark: { en: "Dark", it: "Scuro" },
  theme_system: { en: "Like the device", it: "Come il dispositivo" },
  zoom_in: { en: "Zoom in", it: "Ingrandisci" },
  zoom_out: { en: "Zoom out", it: "Rimpicciolisci" },
  zoom_reset: { en: "Back to the start", it: "Torna all'inizio" },
  choose: { en: "Or choose one", it: "Oppure scegli" },
  no_data: { en: "No data", it: "Nessun dato" },
  play: { en: "Play", it: "Avvia" },
  pause: { en: "Pause", it: "Pausa" },
  notes_hide: { en: "Hide notes", it: "Nascondi note" },
  notes_show_one: { en: "Show 1 note", it: "Mostra 1 nota" },
  notes_show: { en: "Show {count} notes", it: "Mostra {count} note" },
  map_label: {
    en: "Map. Arrow keys move it, plus and minus zoom, Enter chooses the place in the middle.",
    it: "Mappa. Le frecce la spostano, più e meno cambiano lo zoom, Invio sceglie il luogo al centro.",
  },
  failed: { en: "The map could not be loaded.", it: "Non è stato possibile caricare la mappa." },
} satisfies Record<string, Words>;

/** A common text, with {placeholders} filled in. */
export function common(lang: Language, key: keyof typeof COMMON, values: Record<string, string | number> = {}): string {
  return COMMON[key][lang].replace(/\{(\w+)\}/g, (whole, name: string) => String(values[name] ?? whole));
}

export interface NumberStyle {
  digits?: number; // decimals, always shown
  signed?: boolean; // "+" before gains
  suffix?: string; // "%", " km"
}

/** A number as the language writes it: 1,234.5 or 1.234,5. */
export function formatNumber(lang: Language, value: number, { digits = 0, signed = false, suffix = "" }: NumberStyle = {}): string {
  return (
    new Intl.NumberFormat(lang === "it" ? "it-IT" : "en-GB", {
      minimumFractionDigits: digits,
      maximumFractionDigits: digits,
      signDisplay: signed ? "exceptZero" : "auto",
      useGrouping: true,
    })
      .format(Math.abs(value) < 0.5 / 10 ** digits ? 0 : value) // never "-0"
      .replace("-", "−") + suffix
  );
}

/** A share as a percentage: 0.125 is 12.5%. */
export function formatShare(lang: Language, share: number, style: NumberStyle = {}): string {
  return formatNumber(lang, share * 100, { ...style, suffix: "%" });
}

/** Text safe to place inside HTML. Use it for every name that comes from a data file. */
export function escapeHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}
