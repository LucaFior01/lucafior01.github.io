// Whether the notes about the data are shown. They can fill a phone's screen,
// so the viewer can hide them. Like the theme, the choice is kept in the
// browser (localStorage) rather than in the link.

import { common, type Language } from "./words";

const STORAGE_KEY = "maps-notes";

export function storedHidden(): boolean {
  try {
    return window.localStorage.getItem(STORAGE_KEY) === "hidden";
  } catch {
    return false;
  }
}

export function storeHidden(hidden: boolean): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, hidden ? "hidden" : "shown");
  } catch {
    // Private browsing can refuse storage; the choice then lasts until the page closes.
  }
}

/** The notes with their show/hide button. Hidden notes are still counted, so nobody misses that they exist. */
export function notesHtml(lang: Language, hidden: boolean, notes: readonly string[]): string {
  if (notes.length === 0) return "";
  const label = common(lang, !hidden ? "notes_hide" : notes.length === 1 ? "notes_show_one" : "notes_show", { count: notes.length });
  const shown = hidden ? "" : notes.map((note) => `<p class="note">${note}</p>`).join("");
  return `<button type="button" class="notes-toggle" data-notes aria-expanded="${!hidden}">${label}</button>${shown}`;
}
