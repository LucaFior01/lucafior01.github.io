// Italy by train time: every town coloured by the fastest train journey from a
// chosen start, or moved to where that time would put it.

import { geoPath, type GeoProjection } from "d3-geo";
import { oneSided, type Scale, type Theme } from "../website/shared/colour";
import { barLegend } from "../website/shared/legend";
import type { Fill } from "../website/shared/map";
import { Page, start as open } from "../website/shared/page";
import type { Box, Frame, Point } from "../website/shared/projection";
import { MAX_PIXELS_PER_RADIAN } from "../website/shared/projection";
import { joined, loadTopology, shapesOf, type Shape } from "../website/shared/shapes";
import { escapeHtml, formatNumber } from "../website/shared/words";
import townsUrl from "../commuters/data/towns.topo.json?url";
import { about } from "./about";
import { at, duration, journeysFrom, kilometres, type Data, type Journey } from "./data";
import dataUrl from "./data/stations.json?url";
import { beside, type Area } from "./labels";
import { STORIES, type Story } from "./stories";
import { apart, boxAround, circle, ring, ringHours, spot, stretched, type Moved } from "./stretch";
import "./style.css";
import { INTRO, TITLE, say } from "./words";

const FILES = import.meta.glob<string>("./data/from/*.bin", { query: "?url", import: "default", eager: true });
const ROME = "058091";
const ITALY: [[number, number], [number, number]] = [[6.6, 36.4], [18.6, 47.1]];
const LONGEST = 8; // hours at the end of the colour scale, the same from every start so that starts compare
const HOURS_COUNTED = [2, 4, 8];
const MOVE = 900; // milliseconds
const MOST_PICKS = 8; // places shown together; one more lets go of the first
/** Pixels between two circles that can both be pressed, and pixels beside a circle that still press it. */
const ROOM = { mouse: 8, finger: 16 };
const ACCENT: Record<Theme, string> = { light: "#c44e00", dark: "#ff8a4a" };
/** Cities named on the stretched map, whose shape alone does not say where one is. The first ones win where names collide. */
const NAMED = ["058091", "015146", "063049", "001272", "082053", "010025", "037006", "048017", "072006", "087015", "027042", "092009", "066049", "080063", "042002", "075035", "032006"];

const PICTURE = new URLSearchParams(window.location.search).has("picture"); // the front page's
const FINGER = window.matchMedia("(pointer: coarse)").matches;

const GREY: Record<Theme, { none: string; missing: string }> = {
  light: { none: "#cfc8ba", missing: "#9c968b" },
  dark: { none: "#333a45", missing: "#626b78" },
};

async function get(url: string): Promise<Response> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return response;
}

open(async () => {
  const [topology, data] = await Promise.all([loadTopology(townsUrl), get(dataUrl).then((response) => response.json() as Promise<Data>)]);
  const towns = shapesOf(topology);
  if (towns.length !== data.station.length) throw new Error("The outlines and the journeys have different towns");
  const position = new Map(towns.map(({ id }, index) => [id, index]));
  const provinceOf = (id: string): string => data.provinces[String(Number(id.slice(0, 3)))] ?? "";
  // Some towns share a name, so the lists add the province.
  const taken = new Map<string, number>();
  for (const { name } of towns) taken.set(name.it, (taken.get(name.it) ?? 0) + 1);
  for (const { id, name } of towns) {
    if ((taken.get(name.it) ?? 0) > 1) name.en = name.it = `${name.it} (${provinceOf(id)})`;
  }
  const italy = joined(topology, () => "italy").map(({ feature }) => feature);
  const placeOf = (station: number): Point => {
    const [, lon, lat] = at(data.stations, station);
    return [lon, lat];
  };
  const residentsOf = (station: number): number => at(data.residents, at(data.stations, station)[3]);
  const MOST_PEOPLE = Math.max(...data.residents);
  const townOf = (station: number): string => at(towns, at(data.stations, station)[3]).id;

  // The journeys from one province are one file, kept once loaded.
  const files = new Map<string, Promise<ArrayBuffer>>();
  const journeysOf = async (station: number): Promise<(Journey | null)[]> => {
    const url = FILES[`./data/from/${at(data.stations, station)[4]}.bin`] ?? "";
    let file = files.get(url);
    if (file === undefined) {
      file = get(url).then((response) => response.arrayBuffer());
      files.set(url, file);
      file.catch(() => files.delete(url));
    }
    return journeysFrom(data, station, await file);
  };

  const query = new URLSearchParams(window.location.search);
  const startable = (id: string | null): number | undefined => {
    const town = id === null ? undefined : position.get(id);
    return town !== undefined && at(data.station, town) >= 0 ? town : undefined;
  };
  let story = STORIES.find(({ id }) => id === query.get("story")) ?? null;
  let from = startable(query.get("from")) ?? position.get(ROME) ?? 0; // a town
  let picks = (query.get("to") ?? "").split(",").filter((id) => startable(id) !== undefined).slice(0, MOST_PICKS); // the chosen destinations, towns
  let wantStretch = query.get("stretch") === "1";
  let journeys: (Journey | null)[] | null = await journeysOf(at(data.station, from)); // null while loading
  let failed = false;
  let isStretched = false;
  let spots: Moved[] = []; // where each station is drawn now, on the stretched map
  let around: Box = ITALY; // what the whole stretched map covers
  let size = { perKm: 1, closer: 1, side: 700 }; // how large it is drawn: pixels per kilometre, zoom, the frame's shorter side
  let circled = new Set<number>(); // the stations drawn as circles there; the rest are dots until the map is zoomed in
  let circledFor = "";
  let motion = 0; // number of the running movement; raising it stops the movement
  let moving = false;
  let painted = "";

  const startStation = (): number => at(data.station, from);
  const journeyTo = (town: number): Journey | null => {
    const station = at(data.station, town);
    return station < 0 ? null : (journeys?.[station] ?? null);
  };

  // ---- Controls ----
  const field = document.createElement("label");
  field.className = "field";
  const fieldName = document.createElement("span");
  const select = document.createElement("select");
  field.append(fieldName, select);
  const starts = towns.filter((_, town) => at(data.station, town) >= 0 && at(data.away, town) === 0);
  select.addEventListener("change", () => {
    story = null;
    void setStart(select.value);
  });
  const switches = document.createElement("div");
  switches.className = "chips";
  const stretchButton = chip(switches, () => {
    wantStretch = !wantStretch;
    page.changed();
    showStretch();
  });
  const stretchText = document.createElement("p");
  const places = document.createElement("div");
  const heading = document.createElement("h2");
  const list = document.createElement("div");
  list.className = "chips";
  const text = document.createElement("p");
  text.setAttribute("aria-live", "polite");
  places.append(heading, list, text);
  const storyButtons = STORIES.map((entry) => ({ entry, button: chip(list, () => void tell(story === entry ? null : entry)) }));

  async function tell(next: Story | null): Promise<void> {
    story = next;
    page.changed();
    if (next === null) return;
    await setStart(next.start);
    if (story !== next) return; // another one was pressed meanwhile
    picks = next.facts.filter(([start]) => start === next.start).map(([, town]) => town);
    page.choose(next.town);
    if (!isStretched) page.map.flyToBox(next.box);
  }

  async function setStart(id: string): Promise<void> {
    const town = startable(id);
    if (town === undefined || (town === from && journeys !== null)) return;
    from = town;
    journeys = null;
    failed = false;
    picks = picks.filter(canPick);
    page.changed();
    try {
      const found = await journeysOf(at(data.station, town));
      if (from !== town) return;
      journeys = found;
    } catch (error) {
      console.error(error);
      if (from === town) failed = true;
    }
    page.changed();
    showStretch();
  }

  // ---- The chosen destinations ----

  const canPick = (id: string): boolean => {
    const station = at(data.station, position.get(id) ?? 0);
    return station >= 0 && station !== startStation();
  };
  function pick(id: string): void {
    if (picks.includes(id) || !canPick(id)) return;
    picks = [...picks, id].slice(-MOST_PICKS);
  }
  function drop(id: string): void {
    picks = picks.filter((other) => other !== id);
    if (page.chosen === id) page.choose(null);
    page.changed();
  }
  const timeOf = (id: string): string => {
    const journey = journeyTo(position.get(id) ?? 0);
    return journey === null ? "" : duration(journey.minutes);
  };

  /** Where a station is drawn now, or null when the stretched map leaves it out. */
  function drawnAt(station: number): Point | null {
    if (!isStretched || station === startStation()) return placeOf(station);
    return spots.find((moved) => moved.station === station)?.at ?? null;
  }

  function outlinePicks(): void {
    const chosen = new Set(picks);
    const shapes = isStretched ? shapesFor(spots.filter(({ station }) => chosen.has(townOf(station)))) : towns.filter(({ id }) => chosen.has(id));
    page.map.setLines([{ shapes, width: 2 }]);
  }

  // ---- The stretched map ----

  /** The stations that can be reached, where they are and where their time puts them. Large towns first, so that small ones lie on top. */
  function targets(): Moved[] {
    const start = placeOf(startStation());
    return (journeys ?? [])
      .flatMap((journey, station) => (journey === null ? [] : [{ station, at: stretched(start, placeOf(station), journey.minutes) }]))
      .sort((a, b) => residentsOf(b.station) - residentsOf(a.station));
  }

  const radiusOf = (station: number): number => circle(residentsOf(station), MOST_PEOPLE, size.side, size.closer); // pixels

  /** Choose which of the stations, at these places, have room for a circle. */
  function makeRoom(places: readonly Moved[], perKm: number): void {
    circledFor = [...picks, page.chosen, from].join();
    if (perKm > (0.9 * MAX_PIXELS_PER_RADIAN) / 6371) {
      circled = new Set(places.map(({ station }) => station)); // the closest look shows them all
      return;
    }
    const first = new Set([...picks, ...(page.chosen === null ? [] : [page.chosen])].map((id) => at(data.station, position.get(id) ?? 0)));
    first.add(startStation());
    const order = [...places].sort((a, b) => Number(first.has(b.station)) - Number(first.has(a.station))); // keeps the larger towns first otherwise
    const wide = 111.2 * perKm;
    const shrunk = Math.cos((placeOf(startStation())[1] * Math.PI) / 180);
    const circles = order.map(({ station, at: [lon, lat] }) => ({ x: lon * wide * shrunk, y: lat * wide, radius: radiusOf(station) }));
    const free = apart(circles, FINGER ? ROOM.finger : ROOM.mouse);
    circled = new Set(order.filter(({ station }, k) => free[k] || first.has(station)).map(({ station }) => station));
  }

  /** Draw the circles again for how large the map is now. */
  function refit(): void {
    if (!isStretched || moving) return;
    makeRoom(spots, size.perKm);
    page.map.setShapes(shapesFor(spots));
    page.hovered = null; // the map forgets it with the old shapes, and finds it again when the pointer moves
    outlinePicks();
  }

  const shapesFor = (moved: readonly Moved[]): Shape[] =>
    moved.filter(({ station }) => circled.has(station)).map(({ station, at: place }) => {
      const id = townOf(station);
      const radius = radiusOf(station);
      return { id, name: at(towns, position.get(id) ?? 0).name, feature: spot(place, radius / size.perKm, radius > 5 ? 40 : 10) };
    });

  /** Read how large the map is drawn. True when the circles have to follow. */
  function measure(projection: GeoProjection, frame: Frame): boolean {
    const [lon, lat] = placeOf(startStation());
    const [a, b] = [projection([lon, lat - 0.05]), projection([lon, lat + 0.05])];
    if (a === null || b === null) return false;
    const perKm = Math.hypot(a[0] - b[0], a[1] - b[1]) / 11.12;
    const [[west, south], [east, north]] = around;
    const whole = Math.min(frame.width / ((east - west) * 111.2 * Math.cos((lat * Math.PI) / 180)), frame.height / ((north - south) * 111.2));
    const now = { perKm, closer: perKm / whole, side: Math.min(frame.width, frame.height) };
    if (Math.abs(now.perKm / size.perKm - 1) < 0.01 && now.side === size.side) return false;
    size = now;
    return true;
  }

  /** Bring the shapes on the map in line with the switch and the start, moving the stations there. */
  function showStretch(fly = true): void {
    if (journeys === null || (!wantStretch && !isStretched)) return;
    motion += 1;
    moving = true;
    const number = motion;
    const back = !wantStretch;
    const before = new Map(spots.map(({ station, at: place }) => [station, place]));
    const goal = back ? spots.map(({ station }) => ({ station, at: placeOf(station) })) : targets();
    const origin = goal.map(({ station }) => before.get(station) ?? placeOf(station));
    // The furthest few would shrink everything else.
    const near = goal.filter(({ station }) => (journeys?.[station]?.minutes ?? 0) <= farthest(0.98) * 60);
    around = back ? ITALY : boxAround([placeOf(startStation()), ...near.map(({ at: place }) => place)]);
    if (!back) {
      // A town without its own station is shown by the one it uses.
      const drawn = (id: string): string => townOf(at(data.station, position.get(id) ?? 0));
      const chosen = page.chosen !== null && at(data.station, position.get(page.chosen) ?? 0) >= 0 ? drawn(page.chosen) : null;
      picks = [...new Set(picks.map(drawn))];
      isStretched = true;
      painted = "";
      circled = new Set(goal.map(({ station }) => station)); // all, for the list of places
      page.setShapes(shapesFor(goal));
      page.choose(chosen);
      makeRoom(goal, size.perKm / size.closer);
    }
    if (back) page.map.goHome();
    else if (fly) page.map.flyToBox(around);
    const begun = performance.now();
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const step = (now: number): void => {
      if (number !== motion) return;
      const t = still ? 1 : Math.min(1, Math.max(0, (now - begun) / MOVE));
      const eased = t < 0.5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2;
      spots = goal.map(({ station, at: [lon, lat] }, k) => {
        const [x, y] = at(origin, k);
        return { station, at: [x + (lon - x) * eased, lat === y ? y : y + (lat - y) * eased] };
      });
      page.map.setShapes(shapesFor(spots));
      outlinePicks();
      if (t < 1) {
        requestAnimationFrame(step);
        return;
      }
      moving = false;
      refit();
      if (back) {
        isStretched = false;
        spots = [];
        painted = "";
        page.setShapes(towns);
      }
      page.changed();
    };
    requestAnimationFrame(step);
  }

  /** Hours within which this share of the stations lies. */
  function farthest(share: number): number {
    const minutes = (journeys ?? []).flatMap((journey) => (journey === null ? [] : [journey.minutes])).sort((a, b) => a - b);
    return (minutes[Math.floor(share * (minutes.length - 1))] ?? 60) / 60;
  }

  const rings = () => ringHours(farthest(0.98)).map((hours) => ({ hours, circle: ring(placeOf(startStation()), hours) }));

  /** Under the stations: the real Italy and rings of hours. */
  function drawUnder(context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame): void {
    if (measure(projection, frame) && !moving) {
      requestAnimationFrame(refit);
    }
    const style = getComputedStyle(page.controls);
    const path = geoPath(projection, context);
    context.fillStyle = style.getPropertyValue("--map-nodata");
    context.beginPath();
    for (const feature of italy) path(feature);
    context.fill();
    context.lineWidth = 1;
    context.strokeStyle = style.getPropertyValue("--map-nodata-line");
    for (const { circle: line } of rings()) {
      context.beginPath();
      path(line);
      context.stroke();
    }
    const colour = scaleOf(page.theme);
    for (const { station, at: place } of spots) {
      const [x, y] = circled.has(station) ? [NaN, 0] : path.centroid({ type: "Point", coordinates: place });
      if (Number.isNaN(x)) continue;
      context.fillStyle = colour((journeys?.[station]?.minutes ?? 0) / 60);
      context.beginPath();
      context.arc(x, y, 1.1, 0, 2 * Math.PI);
      context.fill();
    }
  }

  /** Over everything: the start, the chosen places with their times, and on the stretched map the hours and some cities. */
  function drawOver(context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame): void {
    if (PICTURE) return; // names are too small to read there
    const style = getComputedStyle(page.controls);
    const path = geoPath(projection);
    const colour = (key: string): string => style.getPropertyValue(key);
    const font = (weight: number, pixels: number): string => `${weight} ${pixels}px ${colour("--sans")}`;
    context.textBaseline = "middle";
    context.lineJoin = "round";
    const write = (label: string, x: number, y: number): void => {
      context.lineWidth = 4;
      context.strokeStyle = colour("--bg");
      context.strokeText(label, x, y);
      context.fillText(label, x, y);
    };
    if (isStretched) {
      context.font = font(400, 11);
      context.fillStyle = colour("--muted");
      context.textAlign = "center";
      for (const { hours, circle: line } of rings()) {
        const [[, top], [, bottom]] = path.bounds(line);
        for (const y of [top + 9, bottom - 9]) write(`${hours} h`, path.centroid(line)[0], y);
      }
    }
    context.textAlign = "left";
    const taken: Area[] = [];
    /** A name beside a place, on the first side with room. The ones that matter are written even without. */
    const label = (station: number, name: string, time: string, always: boolean, dot: number): void => {
      const place = drawnAt(station);
      if (place === null) return;
      const [x, y] = path.centroid({ type: "Point", coordinates: place });
      if (Number.isNaN(x)) return;
      const radius = Math.max(dot, isStretched ? radiusOf(station) : 0);
      if (dot > 0) {
        context.beginPath();
        context.arc(x, y, dot, 0, 2 * Math.PI);
        context.fillStyle = ACCENT[page.theme];
        context.fill();
        context.lineWidth = 1.5;
        context.strokeStyle = colour("--bg");
        context.stroke();
      }
      context.font = font(700, 12);
      const first = context.measureText(time === "" ? name : `${name}  `).width;
      const wide = first + context.measureText(time).width;
      const spotted = beside([x, y], radius + (time === "" ? 5 : 9), wide, taken, frame);
      if (spotted === null && !always) return;
      const [left, middle] = spotted ?? [x + radius + 9, y];
      taken.push([left - 6, middle - 10, left + wide + 6, middle + 10]);
      if (time === "") {
        context.fillStyle = colour("--ink");
        write(name, left, middle);
        return;
      }
      context.beginPath();
      context.roundRect(left - 5, middle - 10, wide + 10, 20, 6);
      context.fillStyle = colour("--panel-solid");
      context.fill();
      context.lineWidth = 1;
      context.strokeStyle = colour("--line");
      context.stroke();
      context.fillStyle = colour("--ink");
      context.fillText(name, left, middle);
      context.fillStyle = ACCENT[page.theme];
      context.fillText(time, left + first, middle);
    };
    const nameOf = (id: string): string => at(towns, position.get(id) ?? 0).name[page.lang];
    label(startStation(), at(towns, from).name[page.lang], "", true, 5);
    for (const id of picks) label(at(data.station, position.get(id) ?? 0), nameOf(id), journeys === null ? "" : timeOf(id) || say(page.lang, "no_train"), true, isStretched ? 0 : 3.5);
    if (!isStretched || moving) return;
    for (const id of NAMED) {
      const station = at(data.station, position.get(id) ?? 0);
      if (station !== startStation() && !picks.includes(id)) label(station, nameOf(id), "", false, 0);
    }
  }

  const scaleOf = (theme: Theme): Scale => oneSided([0, LONGEST], theme);

  const page: Page = new Page({
    title: TITLE,
    intro: INTRO,
    home: ITALY,
    about: (lang) => about(lang, data),
    settings: () => ({
      from: at(towns, from).id === ROME ? "" : at(towns, from).id,
      stretch: wantStretch ? "1" : "",
      story: story?.id ?? "",
      to: picks.length === 1 && picks[0] === page.chosen ? "" : picks.join(","),
    }),
    // The first press on a place adds it to the others; one more on the same lets go of it.
    onPress: (id) => {
      if (id !== null && id === page.chosen) drop(id);
      else page.choose(id);
    },
    table: () => ({
      file: `train-time-from-${at(towns, from).id}.csv`,
      rows: [
        ["town_code", "town", "province", "station", "km_to_station", "minutes", "changes", "replacement_bus", "straight_line_km"],
        ...towns.map(({ id, name }, town) => {
          const station = at(data.station, town);
          const journey = journeyTo(town);
          return [
            id,
            name.it,
            provinceOf(id),
            station < 0 ? "" : at(data.stations, station)[0],
            station < 0 ? "" : at(data.away, town),
            journey?.minutes ?? "",
            journey?.changes ?? "",
            journey === null ? "" : Number(journey.bus),
            journey === null ? "" : Math.round(kilometres(at(data.stations, startStation()), at(data.stations, station))),
          ];
        }),
      ],
    }),
    render: ({ lang, theme, map }) => {
      const scale = scaleOf(theme);
      if (page.chosen !== null) pick(page.chosen);
      const startName = at(towns, from).name[lang];
      const values = { start: startName };

      const paint = [from, journeys !== null, theme, isStretched].join();
      if (paint !== painted && (journeys !== null || failed)) {
        painted = paint;
        const fills = new Map<string, Fill>();
        towns.forEach(({ id }, town) => {
          const journey = journeyTo(town);
          if (journey !== null) fills.set(id, { colour: scale(journey.minutes / 60) });
          else if (id in data.withoutData) fills.set(id, { colour: GREY[theme].missing });
          else if (at(data.station, town) >= 0 && !failed) fills.set(id, { colour: GREY[theme].none });
        });
        map.setFills(fills);
        map.setUnder(isStretched ? drawUnder : null);
        map.setAllowance(isStretched ? (FINGER ? ROOM.finger : ROOM.mouse) * 0.8 : 0);
      }
      map.setOver(drawOver);
      if (isStretched && !moving && circledFor !== [...picks, page.chosen, from].join()) refit();
      outlinePicks();
      const shown = page.shown === null ? undefined : position.get(page.shown);
      const line = { colour: ACCENT[theme], width: 1.5 };
      map.setRoutes(
        moving
          ? []
          : picks.flatMap((id) => {
              const station = at(data.station, position.get(id) ?? 0);
              const place = drawnAt(station);
              if (place === null || journeyTo(position.get(id) ?? 0) === null) return [];
              // Stretched, from where the place really is to where its time puts it.
              return [{ ...line, points: [placeOf(isStretched ? station : startStation()), place], dashed: isStretched }];
            }),
      );

      // ---- Controls ----
      fieldName.textContent = say(lang, "start");
      if (select.dataset["lang"] !== lang) {
        select.dataset["lang"] = lang;
        const names = starts.map(({ id, name }) => [name[lang], id] as const).sort(([a], [b]) => a.localeCompare(b, lang));
        select.replaceChildren(...names.map(([name, id]) => new Option(name, id)));
      }
      // A start without its own station is not in the list: the town it borrows one from is.
      select.value = townOf(startStation());
      stretchButton.textContent = say(lang, "stretch");
      stretchButton.setAttribute("aria-pressed", String(wantStretch));
      stretchText.textContent = say(lang, "stretch_on", values);
      stretchText.hidden = !wantStretch;
      heading.textContent = say(lang, "stories");
      for (const { entry, button } of storyButtons) {
        button.textContent = entry.label[lang];
        button.setAttribute("aria-pressed", String(entry === story));
      }
      text.textContent = (story?.text[lang] ?? "").replace(/(\d) (?=(?:h|min|km)\b)/g, "$1\u00a0"); // keeps "3 h" on one line
      text.hidden = story === null;

      // ---- Legend ----
      const pointed = shown === undefined ? null : journeyTo(shown);
      const greys = isStretched
        ? []
        : [
            [`background:${GREY[theme].none}`, "", say(lang, "key_none")],
            [`background:${GREY[theme].missing}`, "", say(lang, "key_missing")],
            ["", "train-far", say(lang, "key_far")],
          ];
      const circles = isStretched ? `<p class="train-circles">${say(lang, "key_circles")}</p>` : "";
      page.setLegend(
        barLegend(lang, {
          title: say(lang, "legend", values),
          scale,
          low: 0,
          high: LONGEST,
          ticks: [2, 4, 6],
          format: (hours) => `${hours} h`,
          words: ["", say(lang, "or_more")],
          marked: pointed === null ? null : pointed.minutes / 60,
          noData: false,
        }) + `<ul class="legend-key train-greys">${greys.map(([style, kind, label]) => `<li><i class="${kind}" style="${style}"></i>${label}</li>`).join("")}</ul>${circles}`,
      );

      // ---- Card ----
      const row = (label: string, value: string): string => `<div><dt>${label}</dt><dd>${value}</dd></div>`;
      const others = picks.filter((id) => id !== page.shown || picks.length > 1);
      const minutesTo = (id: string): number => journeyTo(position.get(id) ?? 0)?.minutes ?? Infinity;
      const compared =
        others.length === 0 || journeys === null
          ? ""
          : `${shown === undefined ? "" : `<h3 class="train-compared">${escapeHtml(say(lang, "from", values))}</h3>`}<ul class="train-picks">${others
              .sort((a, b) => minutesTo(a) - minutesTo(b))
              .map((id) => {
                const name = escapeHtml(at(towns, position.get(id) ?? 0).name[lang]);
                const label = escapeHtml(say(lang, "drop", { place: at(towns, position.get(id) ?? 0).name[lang] }));
                return `<li><button type="button" class="train-pick" data-show="${id}" aria-pressed="${String(id === page.chosen)}"><span>${name}</span><strong>${timeOf(id) || say(lang, "no_train")}</strong></button><button type="button" class="train-drop" data-drop="${id}" aria-label="${label}">×</button></li>`;
              })
              .join("")}</ul><button type="button" class="chip train-clear" data-clear>${say(lang, "clear")}</button>`;
      const show = (html: string, notes: readonly string[] = []): void => page.setCard(html + compared, notes);
      const loading = journeys === null ? `<p class="card-hint">${say(lang, failed ? "load_failed" : "loading")}</p>` : "";
      if (shown === undefined || page.shown === null) {
        const reached = (hours: number): number => towns.filter((_, town) => (journeyTo(town)?.minutes ?? Infinity) <= hours * 60).length;
        const missed = (journeys ?? []).filter((journey) => journey === null).length;
        show(
          `<h2 class="card-name train-from">${escapeHtml(say(lang, "from", values))}</h2>${loading}${
            journeys === null
              ? ""
              : `<dl class="card-rows">${HOURS_COUNTED.map((hours) => row(say(lang, "within", { hours }), formatNumber(lang, reached(hours)))).join("")}</dl>`
          }<p class="card-text">${say(lang, "hint")}</p>`,
          isStretched && missed > 0 ? [say(lang, "note_dots", { count: formatNumber(lang, missed) })] : [],
        );
        return;
      }
      const station = at(data.station, shown);
      const away = at(data.away, shown);
      const title = `<h2 class="card-name">${page.name(page.shown)}</h2><p class="card-note">${escapeHtml(provinceOf(page.shown))}</p>`;
      if (station < 0) {
        const line = data.withoutData[page.shown];
        const why = line === undefined ? say(lang, "no_station") : say(lang, "no_file", { line: at(data.lines, line)[lang] });
        show(`${title}<p class="card-text">${escapeHtml(why)}</p>`);
        return;
      }
      const stationRow = row(say(lang, "station"), escapeHtml(at(data.stations, station)[0]));
      const peopleRow = row(say(lang, "residents"), formatNumber(lang, at(data.residents, shown)));
      const button = `<button type="button" class="chip train-start" data-start="${page.shown}">${say(lang, "start_here")}</button>`;
      const notes = away > 0 ? [say(lang, "note_away", { km: formatNumber(lang, away, { digits: 1 }) })] : [];
      if (station === startStation()) {
        show(`${title}<p class="card-text">${say(lang, shown === from ? "is_start" : "same_station")}</p><dl class="card-rows">${stationRow}</dl>`, notes);
        return;
      }
      if (loading !== "") {
        show(title + loading);
        return;
      }
      if (pointed === null) {
        show(`${title}<p class="card-text">${escapeHtml(say(lang, "no_journey", values))}</p><dl class="card-rows">${stationRow}</dl>${button}`, notes);
        return;
      }
      if (pointed.bus) notes.unshift(say(lang, "note_bus"));
      const straight = kilometres(at(data.stations, startStation()), at(data.stations, station));
      show(
        `${title}<p class="train-time"><strong>${duration(pointed.minutes)}</strong> <span>${escapeHtml(say(lang, "from_inline", values))}</span></p>
        <dl class="card-rows">${
          row(say(lang, "changes"), pointed.changes === 0 ? say(lang, "direct") : String(pointed.changes)) +
          row(say(lang, "distance"), formatNumber(lang, straight, { suffix: " km" })) +
          row(say(lang, "speed"), formatNumber(lang, (straight / pointed.minutes) * 60, { suffix: " km/h" })) +
          stationRow +
          peopleRow
        }</dl>${button}`,
        notes,
      );
    },
  });
  page.controls.append(field, switches, stretchText, places);
  document.addEventListener("click", (event) => {
    const { show, drop: dropped, clear, start: id } = (event.target as HTMLElement).closest<HTMLElement>("[data-start], [data-show], [data-drop], [data-clear]")?.dataset ?? {};
    if (show !== undefined) page.choose(show === page.chosen ? null : show);
    if (dropped !== undefined) drop(dropped);
    if (clear !== undefined) {
      picks = [];
      page.choose(null);
    }
    if (id === undefined) return;
    story = null;
    page.choose(null);
    void setStart(id);
  });
  picks = picks.filter(canPick);
  page.setShapes(towns);
  showStretch(!query.has("v"));
});

function chip(parent: HTMLElement, press: () => void): HTMLButtonElement {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "chip";
  button.addEventListener("click", press);
  parent.append(button);
  return button;
}
