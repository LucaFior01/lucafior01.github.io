// The map on a canvas: coloured shapes, lines over them, routes, markers,
// hovering, choosing, zooming and panning. It knows nothing about any one
// map's subject. Adapted from popmap (github.com/LucaFior01/popmap).

import { geoBounds, geoGraticule10, geoPath, type GeoPermissibleObjects, type GeoProjection } from "d3-geo";
import { interpolateRgb, interpolateZoom } from "d3-interpolate";
import {
  adaptiveProjection,
  type Box,
  boxesOverlap,
  fitBox,
  type Frame,
  type GeoView,
  panBy,
  pixelsPerRadian,
  placeAt,
  type Point,
  typicalSize,
  visibleBox,
  worldScale,
  zoomAround,
} from "./projection";
import type { Shape } from "./shapes";
import { spotAt, type Spot } from "./spots";

/** How a shape is filled. A shape without a fill has no data, and is hatched in grey. */
export interface Fill {
  colour: string;
  /** Lines over the colour, for a figure to be read with care. */
  hatched?: boolean;
}

/** Outlines drawn over the fills without being filled: provinces over commuter areas. */
export interface Lines {
  shapes: readonly Shape[];
  colour?: string; // the highlight colour if left out
  width?: number;
}

/** A line between places. It follows the shortest way round the globe, also across the date line. */
export interface Route {
  points: readonly Point[]; // longitude, latitude
  colour: string;
  width?: number;
  dashed?: boolean;
}

/** A point that can be pressed. */
export interface Marker {
  id: string;
  place: Point;
  label: string;
  colour: string;
  /** Drawn hollow with a cross: a closed strait. */
  crossed?: boolean;
}

/** The map's own colours, read from the CSS. */
export interface Palette {
  sea: string;
  graticule: string;
  border: string;
  highlight: string;
  noData: string;
  noDataLine: string;
}

export interface MapCallbacks {
  onHover: (id: string | null) => void;
  onSelect: (id: string | null) => void;
  onMarker: (id: string) => void;
  /** The map came to rest somewhere new. */
  onView: (view: GeoView) => void;
}

export const WORLD_VIEW: GeoView = { lon: 11, lat: 15, zoom: 1 };
const WHEEL_SPEED = 0.0022;
const KEY_PAN = 80;
const KEY_ZOOM = 1.6;
const TWEEN = 350;
const MARKER_RADIUS = 7;
/** A drawing slower than this (ms) is not repeated while the map moves: its picture is moved instead. */
const SLOW = 24;
const SETTLE = 140;
/** Shapes typically smaller than this (pixels) are drawn without borders. */
const NO_BORDERS = 3;

const reducedMotion = (): boolean => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const easeInOut = (t: number): number => (t < 0.5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2);

export class MapCanvas {
  readonly canvas = document.createElement("canvas");
  private readonly context: CanvasRenderingContext2D;
  private frame: Frame = { width: 1, height: 1 }; // the part no panel covers; the map is fitted to it
  private offset = 0; // where that part starts, from the canvas's left edge
  private ratio = 1;
  private view: GeoView;
  private shapes: readonly Shape[] = [];
  private lines: readonly Lines[] = [];
  private routes: readonly Route[] = [];
  private markers: readonly Marker[] = [];
  private under: ((context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame) => void) | null = null;
  private over: ((context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame) => void) | null = null;
  private allowance = 0;
  private readonly boxes = new WeakMap<Shape, Box>();
  private size: number | null = null; // of a typical shape, in radians
  private lineOutlines: Path2D[] | null = null;
  // While a slow map moves, its last picture is moved in its place.
  private readonly picture = document.createElement("canvas");
  private pictureView: GeoView | null = null;
  private cost = 0; // how long the last full drawing took
  private settle = 0;
  private moving = false;
  private started = false;
  private palette: Palette | null = null;
  private hatch: CanvasPattern | null = null; // no data
  private overHatch: CanvasPattern | null = null; // over a colour
  private outlines: Map<string, Path2D> | null = null; // for the current view
  private fills: ReadonlyMap<string, Fill> = new Map(); // absent: no data
  private previous = new Map<string, string>();
  private tweenStart = Number.NEGATIVE_INFINITY;
  private hovered: string | null = null;
  private selected: string | null = null;
  private crosshair = false;
  private flight = 0; // number of the running flight; raising it stops the flight
  private request = 0;
  private readonly pointers = new Map<number, Point>();
  private travelled = 0; // pixels dragged since the pointer went down

  constructor(
    container: HTMLElement,
    private readonly callbacks: MapCallbacks,
    private readonly touchScrollsPage: () => boolean,
    private readonly covered: () => [number, number], // pixels under panels, left and right
    private readonly home: GeoView | Box,
    start: GeoView | null, // from the link
  ) {
    const context = this.canvas.getContext("2d");
    if (context === null) throw new Error("This browser cannot draw on a canvas.");
    this.context = context;
    this.view = start ?? (Array.isArray(home) ? WORLD_VIEW : home);
    const fitted = start === null;
    this.canvas.className = "map-canvas";
    this.canvas.tabIndex = 0;
    this.canvas.setAttribute("role", "application");
    container.append(this.canvas);
    this.listen();
    this.resize(container);
    if (fitted) this.view = this.homeView();
    this.started = true;
    new ResizeObserver(() => {
      // A view nobody has touched keeps fitting the frame as it changes.
      const untouched = this.atHome();
      this.resize(container);
      if (untouched) this.setView(this.homeView());
    }).observe(container);
  }

  /** The place the map starts from and goes back to. */
  private homeView(): GeoView {
    return Array.isArray(this.home) ? fitBox(this.home, this.frame) : this.home;
  }

  atHome(): boolean {
    const home = this.homeView();
    return Math.abs(home.lon - this.view.lon) + Math.abs(home.lat - this.view.lat) + Math.abs(home.zoom / this.view.zoom - 1) < 1e-3;
  }

  goHome(): void {
    this.flyTo(this.homeView());
  }

  flyToBox(box: Box): void {
    this.flyTo(fitBox(box, this.frame));
  }

  setShapes(shapes: readonly Shape[]): void {
    this.shapes = shapes;
    this.size = null;
    this.hovered = null;
    this.outlines = null;
    this.redraw();
  }

  setLines(lines: readonly Lines[]): void {
    this.lines = lines;
    this.lineOutlines = null;
    this.redraw();
  }

  setRoutes(routes: readonly Route[]): void {
    this.routes = routes;
    this.redraw();
  }

  setMarkers(markers: readonly Marker[]): void {
    this.markers = markers;
    this.redraw();
  }

  /** Something of the map's own, drawn on the sea and under the shapes. */
  setUnder(draw: ((context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame) => void) | null): void {
    this.under = draw;
    this.redraw();
  }

  /** Something of the map's own, drawn last, over everything: names. */
  setOver(draw: ((context: CanvasRenderingContext2D, projection: GeoProjection, frame: Frame) => void) | null): void {
    this.over = draw;
    this.redraw();
  }

  /**
   * For maps whose shapes are round spots: how many pixels beside one still
   * press it. 0, the usual, asks for a press inside the outline. Above 0 every
   * shape is taken for a circle around the middle of its box, so don't use it
   * for real outlines, nor for spots across the date line.
   */
  setAllowance(pixels: number): void {
    this.allowance = pixels;
  }

  setPalette(palette: Palette): void {
    this.palette = palette;
    this.makeHatches();
    this.redraw();
  }

  setFills(fills: ReadonlyMap<string, Fill>): void {
    const now = performance.now();
    this.previous = new Map([...this.fills.keys()].map((id) => [id, this.colourAt(id, now) ?? ""]));
    this.fills = fills;
    // Thousands of shapes change at once rather than fade.
    this.tweenStart = reducedMotion() || this.cost > SLOW ? Number.NEGATIVE_INFINITY : now;
    this.redraw();
  }

  select(id: string | null): void {
    this.selected = id;
    this.redraw();
  }

  zoomBy(factor: number): void {
    this.flyTo(zoomAround(this.view, this.frame, [this.frame.width / 2, this.frame.height / 2], factor), 350);
  }

  /** Fly along d3's smooth zoom path (van Wijk and Nuij 2003). */
  flyTo(target: GeoView, duration = 900): void {
    this.flight += 1;
    const flight = this.flight;
    const from = this.view;
    if (reducedMotion()) return this.setView(target);
    const turn = ((((target.lon - from.lon) % 360) + 540) % 360) - 180; // the short way round
    const path = interpolateZoom([from.lon, from.lat, 300 / from.zoom], [from.lon + turn, target.lat, 300 / target.zoom]);
    const start = performance.now();
    const step = (now: number): void => {
      if (flight !== this.flight) return;
      const t = Math.min(1, Math.max(0, (now - start) / duration));
      const [lon, lat, width] = path(easeInOut(t));
      this.setView({ lon: ((lon + 540) % 360) - 180, lat, zoom: 300 / width });
      if (t < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  }

  private setView(view: GeoView): void {
    this.view = view;
    this.outlines = null;
    this.lineOutlines = null;
    this.moving = true;
    window.clearTimeout(this.settle);
    this.settle = window.setTimeout(() => {
      this.moving = false;
      this.invalidate();
      if (this.started) this.callbacks.onView(this.view);
    }, SETTLE);
    this.invalidate();
  }

  /** Something other than the place changed: the kept picture is out of date. */
  private redraw(): void {
    this.pictureView = null;
    this.invalidate();
  }

  private listen(): void {
    const canvas = this.canvas;
    const pointOf = (event: MouseEvent): Point => [event.offsetX - this.offset, event.offsetY];
    canvas.addEventListener(
      "wheel",
      (event) => {
        event.preventDefault();
        this.flight += 1;
        // A trackpad pinch arrives as a wheel event with Ctrl held, in smaller steps.
        const speed = event.ctrlKey ? WHEEL_SPEED * 4 : WHEEL_SPEED;
        const unit = event.deltaMode === 1 ? 30 : 1;
        this.setView(zoomAround(this.view, this.frame, pointOf(event), Math.exp(-event.deltaY * unit * speed)));
      },
      { passive: false },
    );
    canvas.addEventListener("pointerdown", (event) => {
      this.flight += 1;
      if (this.pointers.size === 0) this.travelled = 0;
      this.pointers.set(event.pointerId, pointOf(event));
      // On a phone one finger scrolls the page, and two move the map.
      if (event.pointerType !== "touch" || !this.touchScrollsPage()) canvas.setPointerCapture(event.pointerId);
    });
    const release = (event: PointerEvent): void => {
      this.pointers.delete(event.pointerId);
    };
    canvas.addEventListener("pointerup", release);
    canvas.addEventListener("pointercancel", release);
    canvas.addEventListener("pointerleave", (event) => {
      if (event.pointerType === "mouse") this.hover(null);
    });
    canvas.addEventListener("pointermove", (event) => {
      const point = pointOf(event);
      const before = this.pointers.get(event.pointerId);
      if (before === undefined) {
        if (event.pointerType !== "mouse") return;
        const marker = this.markerAt(point);
        this.hover(marker === null ? this.shapeAt(point) : null);
        canvas.style.cursor = marker !== null || this.hovered !== null ? "pointer" : "";
        canvas.title = marker?.label ?? "";
        return;
      }
      this.pointers.set(event.pointerId, point);
      const [dx, dy] = [point[0] - before[0], point[1] - before[1]];
      this.travelled += Math.hypot(dx, dy);
      const other = [...this.pointers].find(([id]) => id !== event.pointerId)?.[1];
      if (other !== undefined) {
        const distance = (p: Point): number => Math.hypot(p[0] - other[0], p[1] - other[1]);
        const middle: Point = [(point[0] + other[0]) / 2, (point[1] + other[1]) / 2];
        const zoomed = zoomAround(this.view, this.frame, middle, distance(point) / Math.max(1, distance(before)));
        this.setView(panBy(zoomed, this.frame, dx / 2, dy / 2));
      } else if (event.pointerType !== "touch" || !this.touchScrollsPage()) {
        this.setView(panBy(this.view, this.frame, dx, dy));
      }
    });
    canvas.addEventListener("click", (event) => {
      if (this.travelled >= 5) return;
      const marker = this.markerAt(pointOf(event));
      if (marker !== null) this.callbacks.onMarker(marker.id);
      else this.callbacks.onSelect(this.shapeAt(pointOf(event)));
    });
    canvas.addEventListener("dblclick", (event) => this.flyTo(zoomAround(this.view, this.frame, pointOf(event), 2), 300));
    canvas.addEventListener("keydown", (event) => {
      const moves: Record<string, Point> = {
        ArrowLeft: [KEY_PAN, 0],
        ArrowRight: [-KEY_PAN, 0],
        ArrowUp: [0, KEY_PAN],
        ArrowDown: [0, -KEY_PAN],
      };
      const move = moves[event.key];
      const middle: Point = [this.frame.width / 2, this.frame.height / 2];
      if (move !== undefined) this.setView(panBy(this.view, this.frame, ...move));
      else if (event.key === "+" || event.key === "=") this.zoomBy(KEY_ZOOM);
      else if (event.key === "-") this.zoomBy(1 / KEY_ZOOM);
      else if (event.key === "Enter") this.callbacks.onSelect(this.shapeAt(middle));
      else return;
      event.preventDefault();
      this.crosshair = true;
      this.hover(this.shapeAt(middle));
    });
    canvas.addEventListener("blur", () => {
      this.crosshair = false;
      this.hover(null);
      this.redraw();
    });
  }

  private hover(code: string | null): void {
    if (code === this.hovered) return;
    this.hovered = code;
    this.canvas.style.cursor = code === null ? "" : "pointer";
    this.callbacks.onHover(code);
    this.redraw();
  }

  private shapeAt(point: Point): string | null {
    if (this.allowance > 0) return spotAt(point, this.spots(), this.allowance);
    const place = placeAt(this.view, this.frame, point);
    if (place === null) return null;
    const here: Box = [place, place];
    const [x, y] = [(point[0] + this.offset) * this.ratio, point[1] * this.ratio];
    let found: string | null = null;
    this.context.setTransform(this.ratio, 0, 0, this.ratio, this.offset * this.ratio, 0);
    const outlines = this.currentOutlines();
    for (const shape of this.shapes) {
      // The box first: it is much cheaper than the outline.
      if (!boxesOverlap(this.boxOf(shape), here, 0.05)) continue;
      const outline = outlines.get(shape.id);
      if (outline !== undefined && this.context.isPointInPath(outline, x, y)) found = shape.id;
    }
    return found;
  }

  /** The spots that can be seen, each as a circle around the middle of its box. */
  private spots(): Spot[] {
    const projection = adaptiveProjection(this.view, this.frame);
    return this.shapes.flatMap((shape) => {
      const [[west, south], [east, north]] = this.boxOf(shape);
      const middle = this.drawnAt(projection, [(west + east) / 2, (south + north) / 2]);
      const top = projection([(west + east) / 2, north]);
      return middle === null || top === null ? [] : [{ id: shape.id, middle, radius: Math.hypot(top[0] - middle[0], top[1] - middle[1]) }];
    });
  }

  private markerAt([x, y]: Point): Marker | null {
    if (this.markers.length === 0) return null;
    const projection = adaptiveProjection(this.view, this.frame);
    let nearest: Marker | null = null;
    let least = MARKER_RADIUS + 9; // a fingertip's allowance
    for (const marker of this.markers) {
      const at = this.drawnAt(projection, marker.place);
      if (at === null) continue;
      const distance = Math.hypot(at[0] - x, at[1] - y);
      if (distance < least) [nearest, least] = [marker, distance];
    }
    return nearest;
  }

  /** Where a place is drawn, or null on the far side of the globe. Projecting alone does not cut the far side off. */
  private drawnAt(projection: GeoProjection, place: Point): Point | null {
    const [x] = geoPath(projection).centroid({ type: "Point", coordinates: place });
    return Number.isNaN(x) ? null : projection(place);
  }

  private boxOf(shape: Shape): Box {
    let box = this.boxes.get(shape);
    if (box === undefined) {
      box = geoBounds(shape.feature);
      this.boxes.set(shape, box);
    }
    return box;
  }

  private resize(container: HTMLElement): void {
    const box = container.getBoundingClientRect();
    const [width, height] = [Math.max(1, Math.round(box.width)), Math.max(1, Math.round(box.height))];
    const [left, right] = this.covered();
    this.offset = left;
    this.frame = { width: Math.max(1, width - left - right), height };
    this.ratio = window.devicePixelRatio || 1;
    this.canvas.width = Math.round(width * this.ratio);
    this.canvas.height = Math.round(height * this.ratio);
    this.canvas.style.width = `${width}px`;
    this.canvas.style.height = `${height}px`;
    this.outlines = null;
    this.lineOutlines = null;
    this.pictureView = null;
    this.makeHatches();
    this.draw();
  }

  /** The outlines of a view's shapes. Shapes off the screen are left out. */
  private outlinesOf(shapes: readonly Shape[]): Map<string, Path2D> {
    const projection = adaptiveProjection(this.view, this.frame);
    // The part under the panels is drawn too, so it counts as visible.
    const wide = { width: this.canvas.width / this.ratio, height: this.frame.height };
    const visible = visibleBox({ ...this.view, zoom: this.view.zoom * scaleRatio(this.frame, wide) }, wide);
    const outlines = new Map<string, Path2D>();
    for (const shape of shapes) {
      if (visible !== null && !boxesOverlap(this.boxOf(shape), visible, 1 + this.reach(visible))) continue;
      const outline = new Path2D();
      // d3 only calls moveTo, lineTo and closePath, which a Path2D has too.
      geoPath(projection, outline as unknown as CanvasRenderingContext2D)(shape.feature);
      outlines.set(shape.id, outline);
    }
    return outlines;
  }

  /** Degrees to spare for panels that cover the two sides unequally: the map's middle is not the screen's. */
  private reach([[west], [east]]: Box): number {
    const width = this.canvas.width / this.ratio;
    return ((east - west) * Math.abs(this.offset + this.frame.width / 2 - width / 2)) / width;
  }

  private currentOutlines(): Map<string, Path2D> {
    this.outlines ??= this.outlinesOf(this.shapes);
    return this.outlines;
  }

  private currentLines(): Path2D[] {
    this.lineOutlines ??= this.lines.map(({ shapes }) => {
      const all = new Path2D();
      for (const outline of this.outlinesOf(shapes).values()) all.addPath(outline);
      return all;
    });
    return this.lineOutlines;
  }

  private invalidate(): void {
    if (this.request !== 0) return;
    this.request = requestAnimationFrame(() => {
      this.request = 0;
      this.draw();
    });
  }

  private colourAt(code: string, now: number): string | undefined {
    const to = this.fills.get(code)?.colour;
    const from = this.previous.get(code);
    const t = Math.min(1, (now - this.tweenStart) / TWEEN);
    if (to === undefined || !from || t >= 1) return to;
    return interpolateRgb(from, to)(easeInOut(Math.max(0, t)));
  }

  private makeHatches(): void {
    if (this.palette === null) return;
    this.hatch = this.makeHatch(this.palette.noData, this.palette.noDataLine, 6);
    this.overHatch = this.makeHatch(null, this.palette.border, 7);
  }

  private makeHatch(ground: string | null, line: string, spacing: number): CanvasPattern | null {
    const tile = document.createElement("canvas");
    const size = Math.round(spacing * this.ratio);
    tile.width = size;
    tile.height = size;
    const context = tile.getContext("2d");
    if (context === null) return null;
    if (ground !== null) {
      context.fillStyle = ground;
      context.fillRect(0, 0, size, size);
    }
    context.strokeStyle = line;
    context.lineWidth = size / (ground === null ? 4.5 : 6);
    context.beginPath();
    // The corners are drawn too, so the lines join from tile to tile.
    for (const shift of [-size, 0, size]) {
      context.moveTo(shift - 1, size + 1);
      context.lineTo(shift + size + 1, -1);
    }
    context.stroke();
    const pattern = this.context.createPattern(tile, "repeat");
    pattern?.setTransform(new DOMMatrix([1 / this.ratio, 0, 0, 1 / this.ratio, 0, 0]));
    return pattern;
  }

  /** Move the last full picture to the new view. False when there is none to move. */
  private drawPicture(): boolean {
    const from = this.pictureView;
    if (from === null || !this.moving || this.cost < SLOW) return false;
    const at = adaptiveProjection(this.view, this.frame)([from.lon, from.lat]);
    if (at === null) return false;
    const { context, ratio } = this;
    const scale = this.view.zoom / from.zoom;
    const middle = [(this.offset + this.frame.width / 2) * ratio, (this.frame.height / 2) * ratio] as const;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = this.palette?.sea ?? "";
    context.fillRect(0, 0, this.canvas.width, this.canvas.height);
    context.setTransform(scale, 0, 0, scale, (at[0] + this.offset) * ratio - middle[0] * scale, at[1] * ratio - middle[1] * scale);
    context.drawImage(this.picture, 0, 0);
    return true;
  }

  private draw(): void {
    if (this.drawPicture()) return;
    const start = performance.now();
    this.drawAll();
    this.cost = performance.now() - start;
    if (this.cost < SLOW) return;
    this.picture.width = this.canvas.width;
    this.picture.height = this.canvas.height;
    this.picture.getContext("2d")?.drawImage(this.canvas, 0, 0);
    this.pictureView = this.view;
  }

  private drawAll(): void {
    const { context, palette, frame } = this;
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.clearRect(0, 0, this.canvas.width, this.canvas.height);
    context.setTransform(this.ratio, 0, 0, this.ratio, this.offset * this.ratio, 0);
    if (palette === null) return;
    const now = performance.now();
    // Long edges must curve, so the sea and the grid are drawn with d3's resampling.
    const curved = adaptiveProjection(this.view, frame).precision(0.5);
    const path = geoPath(curved, context);
    context.beginPath();
    path({ type: "Sphere" });
    context.fillStyle = palette.sea;
    context.fill();
    context.beginPath();
    path(geoGraticule10());
    context.strokeStyle = palette.graticule;
    context.lineWidth = 0.6;
    context.stroke();

    if (this.under !== null) {
      context.save();
      this.under(context, curved, frame);
      context.restore();
    }

    const outlines = this.currentOutlines();
    context.lineJoin = "round";
    context.strokeStyle = palette.border;
    // Small shapes get finer borders, or the borders would hide them. The
    // smallest are edged in their own colour, which closes the gaps between them.
    this.size ??= typicalSize(this.shapes.map((shape) => this.boxOf(shape)));
    const size = this.size * pixelsPerRadian(this.view, frame);
    const borders = size >= NO_BORDERS;
    context.lineWidth = borders ? Math.min(1.6, 0.5 + this.view.zoom / 6, size * 0.12) : 0.6;
    for (const [id, outline] of outlines) {
      const fill = this.colourAt(id, now) ?? this.hatch ?? palette.noData;
      if (!borders) context.strokeStyle = fill;
      context.fillStyle = fill;
      context.fill(outline);
      if (this.fills.get(id)?.hatched === true && this.overHatch !== null) {
        context.fillStyle = this.overHatch;
        context.fill(outline);
      }
      context.stroke(outline);
    }
    this.currentLines().forEach((outline, index) => {
      context.strokeStyle = this.lines[index]?.colour ?? palette.highlight;
      context.lineWidth = this.lines[index]?.width ?? 1;
      context.stroke(outline);
    });
    context.strokeStyle = palette.highlight;
    for (const [id, width] of [
      [this.hovered, 1.4],
      [this.selected, 2.2],
    ] as const) {
      const outline = id === null ? undefined : outlines.get(id);
      if (outline === undefined) continue;
      context.lineWidth = width;
      context.stroke(outline);
    }
    this.drawRoutes(path);
    this.drawMarkers(curved, palette);
    if (this.over !== null) {
      context.save();
      this.over(context, curved, frame);
      context.restore();
    }
    context.strokeStyle = palette.highlight;
    if (this.crosshair) {
      const [x, y] = [frame.width / 2, frame.height / 2];
      context.lineWidth = 1.5;
      context.beginPath();
      context.moveTo(x - 10, y);
      context.lineTo(x + 10, y);
      context.moveTo(x, y - 10);
      context.lineTo(x, y + 10);
      context.stroke();
    }
    if (now - this.tweenStart < TWEEN) this.invalidate();
  }

  private drawRoutes(path: (object: GeoPermissibleObjects) => void): void {
    const { context } = this;
    context.save();
    context.lineCap = "round";
    for (const { points, colour, width, dashed } of this.routes) {
      context.beginPath();
      path({ type: "LineString", coordinates: [...points] });
      context.strokeStyle = colour;
      context.lineWidth = width ?? 2;
      context.setLineDash(dashed === true ? [2, 6] : []);
      context.stroke();
    }
    context.restore();
  }

  private drawMarkers(projection: GeoProjection, palette: Palette): void {
    const { context } = this;
    for (const { place, colour, crossed } of this.markers) {
      const at = this.drawnAt(projection, place);
      if (at === null) continue;
      const [x, y] = at;
      context.beginPath();
      context.arc(x, y, MARKER_RADIUS, 0, 2 * Math.PI);
      context.fillStyle = crossed === true ? palette.border : colour;
      context.fill();
      context.lineWidth = 2;
      context.strokeStyle = crossed === true ? colour : palette.border;
      context.stroke();
      if (crossed !== true) continue;
      const arm = MARKER_RADIUS * 0.45;
      context.beginPath();
      context.moveTo(x - arm, y - arm);
      context.lineTo(x + arm, y + arm);
      context.moveTo(x + arm, y - arm);
      context.lineTo(x - arm, y + arm);
      context.stroke();
    }
  }
}

/** How much larger the world is drawn on frame `a` than on `b`, at the same zoom. */
function scaleRatio(a: Frame, b: Frame): number {
  return worldScale(a) / worldScale(b);
}
