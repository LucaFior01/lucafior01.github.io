// What a link keeps, so any view can be shared: the language, the chosen
// place, where the map is, and whatever the map itself adds.

import type { GeoView } from "./projection";
import type { Language } from "./words";

export interface Link {
  lang: Language;
  chosen: string | null;
  view: GeoView | null; // null: where the map starts
}

const OWN = ["lang", "c", "v", "picture"] as const;

export function readLink(query: string, browserLanguage: string): Link {
  const params = new URLSearchParams(query);
  const lang = params.get("lang");
  const fallback: Language = browserLanguage.toLowerCase().startsWith("it") ? "it" : "en";
  return {
    lang: lang === "en" || lang === "it" ? lang : fallback,
    chosen: params.get("c"),
    view: readView(params.get("v")),
  };
}

function readView(text: string | null): GeoView | null {
  const [lon, lat, zoom, ...rest] = (text ?? "").split(",").map((part) => (part === "" ? NaN : Number(part)));
  if (lon === undefined || lat === undefined || zoom === undefined || rest.length > 0) return null;
  return Math.abs(lon) <= 180 && Math.abs(lat) <= 90 && zoom > 0 && zoom < 1000 ? { lon, lat, zoom } : null;
}

/** `extra` holds the map's own settings. An empty value is left out. */
export function writeLink({ lang, chosen, view }: Link, extra: Record<string, string> = {}): string {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(extra)) {
    if ((OWN as readonly string[]).includes(key)) throw new Error(`"${key}" is already used by every map's link`);
    if (value !== "") params.set(key, value);
  }
  if (chosen !== null) params.set("c", chosen);
  if (view !== null) params.set("v", `${view.lon.toFixed(3)},${view.lat.toFixed(3)},${view.zoom.toFixed(2)}`);
  params.set("lang", lang);
  return params.toString().replace(/%2C/g, ",");
}
