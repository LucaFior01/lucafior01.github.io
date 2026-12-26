// The front page's squares, written into index.html when the site is built.

import { previewPath, type MapEntry } from "./catalogue";

function escape(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
}

export function tile({ name, title }: MapEntry): string {
  // The title is the link's text, so the picture needs no description of its own.
  return `<li><a href="/${name}/"><picture>
<source srcset="/${previewPath(name, "dark")}" media="(prefers-color-scheme: dark)" />
<img src="/${previewPath(name, "light")}" alt="" width="720" height="720" />
</picture><span>${escape(title)}</span></a></li>`;
}

export function tiles(maps: readonly MapEntry[]): string {
  return maps.map(tile).join("\n");
}
