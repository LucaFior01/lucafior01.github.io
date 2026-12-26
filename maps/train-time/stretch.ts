// "Stretch by time": every station keeps its direction from the start, and
// moves until its distance on the map stands for the hours needed to reach it.

import { geoCircle, geoDistance, geoInterpolate } from "d3-geo";
import type { Feature, Polygon } from "geojson";
import type { Box, Point } from "../../shared/projection";

/** An hour is drawn as a hundred kilometres. */
export const KM_PER_HOUR = 100;
const KM_PER_RADIAN = 6371;
const KM_PER_DEGREE = (KM_PER_RADIAN * Math.PI) / 180;
const CORNERS = 10;

export const reach = (minutes: number): number => ((minutes / 60) * KM_PER_HOUR) / KM_PER_DEGREE; // degrees

/** Where a place goes. */
export function stretched(start: Point, place: Point, minutes: number): Point {
  const real = geoDistance(start, place);
  if (real < 1e-6) return start;
  const wanted = ((minutes / 60) * KM_PER_HOUR) / KM_PER_RADIAN;
  return geoInterpolate(start, place)(wanted / real);
}

/** A round spot, as an outline the map can fill. */
export function spot([lon, lat]: Point, radius: number): Feature<Polygon> {
  const wide = radius / (KM_PER_DEGREE * Math.cos((lat * Math.PI) / 180));
  const ring = Array.from({ length: CORNERS + 1 }, (_, k): Point => {
    const angle = (-2 * Math.PI * (k % CORNERS)) / CORNERS; // clockwise, as d3 wants an inside
    return [lon + wide * Math.cos(angle), lat + (radius / KM_PER_DEGREE) * Math.sin(angle)];
  });
  return { type: "Feature", properties: {}, geometry: { type: "Polygon", coordinates: [ring] } };
}

/** All the points within a number of hours from the start. */
export const ring = (start: Point, hours: number): Polygon => geoCircle().center(start).radius(reach(hours * 60)).precision(3)();

/** The hours to draw a ring at: few enough to read. */
export function ringHours(most: number): number[] {
  const step = [1, 2, 3, 4, 6].find((hours) => most / hours <= 6) ?? 6;
  return Array.from({ length: Math.ceil(most / step) }, (_, k) => (k + 1) * step);
}

/** A box around the places, with room for the spots at its edge. */
export function boxAround(places: readonly Point[], room = 0.4): Box {
  const [lon, lat] = [places.map((place) => place[0]), places.map((place) => place[1])];
  return [
    [Math.min(...lon) - room, Math.min(...lat) - room],
    [Math.max(...lon) + room, Math.max(...lat) + room],
  ];
}

/** A station and where it is drawn. */
export interface Moved {
  station: number;
  at: Point;
}
