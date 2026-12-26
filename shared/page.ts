// The page every map shares: title, switches, legend, card, zoom buttons and
// the "About" dialog around one map. A map fills in its own words, controls,
// colours and card, and redraws them in `render`, which is called whenever
// the language, the theme, the notes or the chosen place change.

import "./style.css";
import type { Theme } from "./colour";
import { readLink, writeLink, type Link } from "./link";
import { MapCanvas, type Palette } from "./map";
import { notesHtml, storeHidden, storedHidden } from "./notes";
import { tallness, type Box, type GeoView } from "./projection";
import type { Shape } from "./shapes";
import { THEME_CHOICES, resolveTheme, storeChoice, storedChoice, watchSystemTheme, type ThemeChoice } from "./theme";
import { COMMON, common, escapeHtml, type Language, type Words } from "./words";

export interface PageOptions {
  title: Words;
  /** One or two sentences under the title. */
  intro: Words;
  /** Where the map starts: a box of longitudes and latitudes, or a view. */
  home: Box | GeoView;
  /** The "About" dialog, as HTML: what it shows, method, limits, and every source with its licence. */
  about: (lang: Language) => string;
  /** Called after anything that changes what is shown. */
  render: (page: Page) => void;
  /** The map's own settings for the link, as short names and values. */
  settings?: () => Record<string, string>;
  /** A press on the map: a shape, or null beside them all. Left out: it chooses the shape, or lets go of it when pressed again. */
  onPress?: (id: string | null) => void;
  /** A press on a marker. */
  onMarker?: (id: string) => void;
  /** The figures on screen, for the download button. Left out: no button. */
  table?: (lang: Language) => { file: string; rows: (string | number)[][] };
}

const ICONS: Record<ThemeChoice, string> = {
  light:
    '<circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />',
  dark: '<path d="M20 14.5A8 8 0 0 1 9.5 4a8 8 0 1 0 10.5 10.5z" />',
  system: '<rect x="3" y="4" width="18" height="12" rx="2" /><path d="M8 20h8M12 16v4" />',
};
const HOME_ICON =
  '<circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.6 2.4 3.6 5.3 3.6 8.5s-1 6.1-3.6 8.5M12 3.5C9.4 5.9 8.4 8.8 8.4 12s1 6.1 3.6 8.5" />';
const icon = (paths: string): string => `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;

const FRAME = `
  <div class="map"></div>
  <div class="left">
    <header class="masthead">
      <a class="back" href="/">← <span data-word="all_maps"></span></a>
      <h1 class="headline"></h1>
      <p class="intro"></p>
    </header>
    <section class="panel controls" hidden></section>
  </div>
  <div class="right">
    <div class="toolbar">
      <div class="seg" role="group" aria-label="Language / Lingua">
        <button type="button" data-lang="en" lang="en">EN</button><button type="button" data-lang="it" lang="it">IT</button>
      </div>
      <div class="seg seg-icons" role="group" data-label="theme">
        ${THEME_CHOICES.map((choice) => `<button type="button" data-theme-choice="${choice}" data-label="theme_${choice}">${icon(ICONS[choice])}</button>`).join("")}
      </div>
      <button type="button" class="chip" data-do="about" data-word="about"></button>
    </div>
    <aside class="panel legend" hidden></aside>
    <aside class="panel card" hidden>
      <button type="button" class="card-close" data-do="unchoose" data-label="close" hidden>×</button>
      <div class="card-body" aria-live="polite"></div>
      <label class="field card-find"><span data-word="choose"></span><select></select></label>
    </aside>
  </div>
  <div class="zoom panel">
    <button type="button" data-do="zoom-in" data-label="zoom_in">+</button>
    <button type="button" data-do="zoom-out" data-label="zoom_out">−</button>
    <button type="button" data-do="home" data-label="zoom_reset">${icon(HOME_ICON)}</button>
  </div>
  <dialog class="about">
    <h2 data-word="about"></h2>
    <div class="about-body"></div>
    <div class="about-actions">
      <button type="button" data-do="copy" data-word="copy_link"></button>
      <button type="button" data-do="download" data-word="download"></button>
      <button type="button" data-do="close-about" data-word="close"></button>
    </div>
  </dialog>`;

/** One column, with the map above the panels rather than under them (style.css). */
const isNarrow = (): boolean => window.matchMedia("(max-width: 900px)").matches;

export class Page {
  readonly map: MapCanvas;
  /** The panel under the title, for the map's own controls. It shows once something is put in it. */
  readonly controls: HTMLElement;
  hovered: string | null = null;
  theme: Theme = "light";
  private readonly app: HTMLElement;
  private readonly link: Link;
  private readonly systemDark: boolean;
  private themeChoice = storedChoice();
  private notesHidden = storedHidden();
  private names = new Map<string, Words>();
  private queued = false;

  constructor(private readonly options: PageOptions) {
    const app = document.getElementById("app");
    if (app === null) throw new Error("The page needs an element with the id app");
    this.app = app;
    app.className = "app";
    app.innerHTML = FRAME;
    // For the front page's picture: the map alone, without panels.
    const picture = new URLSearchParams(window.location.search).has("picture");
    if (picture) app.dataset["picture"] = "";
    this.link = readLink(window.location.search, navigator.language);
    this.controls = this.find(".controls");

    this.systemDark = watchSystemTheme((prefersDark) => {
      this.theme = resolveTheme(this.themeChoice, prefersDark);
      this.showTheme();
    });
    this.theme = picture ? (this.systemDark ? "dark" : "light") : resolveTheme(this.themeChoice, this.systemDark);
    app.dataset["theme"] = this.theme;

    // On a phone the map is as tall as its place needs, from the world's shape to a little over a square.
    if (Array.isArray(options.home)) {
      app.style.setProperty("--map-shape", String(Math.min(1.2, Math.max(0.58, tallness(options.home)))));
    }
    const edge = (selector: string, side: "left" | "right"): number => this.find(selector).getBoundingClientRect()[side];
    this.map = new MapCanvas(
      this.find(".map"),
      {
        onHover: (id) => {
          this.hovered = id;
          this.changed();
        },
        onSelect: (id) => {
          if (this.options.onPress !== undefined) this.options.onPress(id);
          else this.choose(id === this.chosen ? null : id);
        },
        onMarker: (id) => this.options.onMarker?.(id),
        onView: (view) => {
          this.link.view = this.map.atHome() ? null : view;
          this.saveLink();
        },
      },
      isNarrow,
      () => (picture || isNarrow() ? [0, 0] : [edge(".left", "right"), window.innerWidth - edge(".right", "left")]),
      options.home,
      this.link.view,
    );
    app.addEventListener("click", (event) => this.pressed(event));
    this.find<HTMLSelectElement>(".card-find select").addEventListener("change", (event) => {
      this.choose((event.target as HTMLSelectElement).value || null);
    });
    this.showLanguage();
    this.showTheme();
  }

  get lang(): Language {
    return this.link.lang;
  }

  get chosen(): string | null {
    return this.link.chosen;
  }

  /** The place the card is about: the one under the pointer, or else the chosen one. */
  get shown(): string | null {
    return this.hovered ?? this.chosen;
  }

  /** The words for the current language. */
  say(words: Words): string {
    return words[this.lang];
  }

  /** A place's name in the current language, safe to put in HTML. */
  name(id: string): string {
    return escapeHtml(this.names.get(id)?.[this.lang] ?? id);
  }

  /** The shapes to colour. Their names fill the list of places in the card. */
  setShapes(shapes: readonly Shape[]): void {
    this.names = new Map(shapes.map(({ id, name }) => [id, name]));
    this.hovered = null;
    this.map.setShapes(shapes);
    if (this.chosen !== null && !this.names.has(this.chosen)) this.link.chosen = null;
    this.map.select(this.chosen);
    this.showPlaces();
    this.changed();
  }

  choose(id: string | null): void {
    this.link.chosen = id !== null && this.names.has(id) ? id : null;
    this.map.select(this.chosen);
    this.changed();
  }

  /** Redraw and update the link, once, before the next frame. Call it after changing a setting of the map's own. */
  changed(): void {
    if (this.queued) return;
    this.queued = true;
    requestAnimationFrame(() => {
      this.queued = false;
      this.options.render(this);
      this.controls.hidden = this.controls.childElementCount === 0;
      this.saveLink();
    });
  }

  setLegend(html: string): void {
    const legend = this.find(".legend");
    legend.innerHTML = html;
    legend.hidden = html === "";
  }

  /** The card's contents. `notes` are warnings about the data, which the viewer can hide. */
  setCard(html: string, notes: readonly string[] = []): void {
    this.find(".card-body").innerHTML = html + notesHtml(this.lang, this.notesHidden, notes);
    this.find(".card").hidden = false;
    this.find(".card-close").hidden = this.chosen === null;
    this.find<HTMLSelectElement>(".card-find select").value = this.chosen ?? "";
  }

  private find<T extends HTMLElement = HTMLElement>(selector: string): T {
    const element = this.app.querySelector<T>(selector);
    if (element === null) throw new Error(`No element ${selector}`);
    return element;
  }

  private pressed(event: MouseEvent): void {
    const button = (event.target as HTMLElement).closest("button");
    if (button === null) return;
    const { lang, themeChoice, notes, do: action } = button.dataset;
    if (lang === "en" || lang === "it") {
      this.link.lang = lang;
      this.showLanguage();
      this.changed();
    } else if (themeChoice !== undefined) {
      this.themeChoice = THEME_CHOICES.find((choice) => choice === themeChoice) ?? "system";
      storeChoice(this.themeChoice);
      this.theme = resolveTheme(this.themeChoice, window.matchMedia("(prefers-color-scheme: dark)").matches);
      this.showTheme();
    } else if (notes !== undefined) {
      this.notesHidden = !this.notesHidden;
      storeHidden(this.notesHidden);
      this.changed();
      requestAnimationFrame(() => this.app.querySelector<HTMLElement>("[data-notes]")?.focus({ preventScroll: true }));
    } else if (action === "unchoose") this.choose(null);
    else if (action === "zoom-in") this.map.zoomBy(1.6);
    else if (action === "zoom-out") this.map.zoomBy(1 / 1.6);
    else if (action === "home") this.map.goHome();
    else if (action === "about") this.find<HTMLDialogElement>(".about").showModal();
    else if (action === "close-about") this.find<HTMLDialogElement>(".about").close();
    else if (action === "download") this.download();
    else if (action === "copy") {
      void navigator.clipboard.writeText(window.location.href).then(() => {
        button.textContent = common(this.lang, "copied");
        window.setTimeout(() => (button.textContent = common(this.lang, "copy_link")), 1500);
      });
    }
  }

  private showLanguage(): void {
    const { lang, options } = this;
    document.documentElement.lang = lang;
    document.title = options.title[lang];
    this.find(".headline").textContent = options.title[lang];
    this.find(".intro").textContent = options.intro[lang];
    this.find(".about-body").innerHTML = options.about(lang);
    this.find("[data-do=download]").hidden = options.table === undefined;
    const word = (key: string | undefined): string => common(lang, key as keyof typeof COMMON);
    for (const element of this.app.querySelectorAll<HTMLElement>("[data-word]")) element.textContent = word(element.dataset["word"]);
    for (const element of this.app.querySelectorAll<HTMLElement>("[data-label]")) {
      element.setAttribute("aria-label", word(element.dataset["label"]));
    }
    for (const button of this.app.querySelectorAll<HTMLElement>("[data-lang]")) {
      button.setAttribute("aria-pressed", String(button.dataset["lang"] === lang));
    }
    this.map.canvas.setAttribute("aria-label", common(lang, "map_label"));
    this.showPlaces();
  }

  private showPlaces(): void {
    const { lang } = this;
    const places = [...this.names].sort(([, a], [, b]) => a[lang].localeCompare(b[lang], lang));
    const select = this.find<HTMLSelectElement>(".card-find select");
    select.replaceChildren(new Option("–", ""), ...places.map(([id, name]) => new Option(name[lang], id)));
    select.value = this.chosen ?? "";
  }

  private showTheme(): void {
    this.app.dataset["theme"] = this.theme;
    const style = getComputedStyle(this.app);
    document.body.style.background = style.getPropertyValue("--bg");
    const colour = (key: string): string => style.getPropertyValue(`--map-${key}`).trim();
    const palette: Palette = {
      sea: colour("sea"),
      graticule: colour("graticule"),
      border: colour("border"),
      highlight: colour("highlight"),
      noData: colour("nodata"),
      noDataLine: colour("nodata-line"),
    };
    this.map.setPalette(palette);
    for (const button of this.app.querySelectorAll<HTMLElement>("[data-theme-choice]")) {
      button.setAttribute("aria-pressed", String(button.dataset["themeChoice"] === this.themeChoice));
    }
    this.changed();
  }

  private saveLink(): void {
    if ("picture" in this.app.dataset) return;
    window.history.replaceState(null, "", `?${writeLink(this.link, this.options.settings?.())}`);
  }

  private download(): void {
    const table = this.options.table?.(this.lang);
    if (table === undefined) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv(table.rows)], { type: "text/csv" }));
    link.download = table.file;
    link.click();
    URL.revokeObjectURL(link.href);
  }
}

export function csv(rows: readonly (readonly (string | number)[])[]): string {
  const cell = (value: string | number): string => (/[",\n]/.test(String(value)) ? `"${String(value).replace(/"/g, '""')}"` : String(value));
  return rows.map((row) => row.map(cell).join(",")).join("\n") + "\n";
}

/** Start a map, and say so in the page if it cannot load. */
export function start(load: () => Promise<void>): void {
  load().catch((error: unknown) => {
    console.error(error);
    const message = document.createElement("p");
    message.className = "loading";
    message.textContent = common(readLink(window.location.search, navigator.language).lang, "failed");
    document.getElementById("app")?.append(message);
  });
}
