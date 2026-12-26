// Outlines from the files in boundaries/, as shapes the map can draw.

import type { Feature, FeatureCollection, Geometry, MultiPolygon } from "geojson";
import { feature, merge } from "topojson-client";
import type { MultiPolygon as TopoMultiPolygon, Polygon as TopoPolygon, Topology } from "topojson-specification";
import type { Words } from "./words";

export interface Shape {
  id: string;
  name: Words;
  feature: Feature<Geometry>;
}

interface Properties {
  code: string;
  name: string;
  name_en?: string;
  name_it?: string;
}

/** The world file has the UN's long names for these. */
const SHORT_NAMES: Record<string, Words> = {
  USA: { en: "United States", it: "Stati Uniti" },
  CHN: { en: "China", it: "Cina" },
};

function units(topology: Topology) {
  const object = topology.objects["units"];
  if (object === undefined || object.type !== "GeometryCollection") throw new Error("The boundary file has no units");
  return object;
}

export function shapesOf(topology: Topology): Shape[] {
  const { features } = feature(topology, units(topology)) as FeatureCollection<Geometry, Properties>;
  return features.map((shape) => {
    const { code, name, name_en, name_it } = shape.properties;
    return { id: code, name: SHORT_NAMES[code] ?? { en: name_en ?? name, it: name_it ?? name }, feature: shape };
  });
}

/**
 * Join shapes into larger ones, without the borders between them: the 27 EU
 * members as one buyer, or towns into commuter areas. `groupOf` gives a
 * shape's group, or null to leave it out of the joining: it stays as it is.
 */
export function joined(topology: Topology, groupOf: (code: string) => string | null, names: Record<string, Words> = {}): Shape[] {
  const groups = new Map<string, (TopoPolygon<object | null> | TopoMultiPolygon<object | null>)[]>();
  for (const geometry of units(topology).geometries) {
    const group = groupOf((geometry.properties as Properties).code);
    if (group === null || (geometry.type !== "Polygon" && geometry.type !== "MultiPolygon")) continue;
    groups.set(group, [...(groups.get(group) ?? []), geometry]);
  }
  const wholes = [...groups].map(([id, parts]) => {
    // topojson's types want one kind of polygon in the list; it takes both.
    const geometry: MultiPolygon = merge(topology, parts as TopoPolygon[]);
    return { id, name: names[id] ?? { en: id, it: id }, feature: { type: "Feature", properties: {}, geometry } } satisfies Shape;
  });
  return [...shapesOf(topology).filter(({ id }) => groupOf(id) === null), ...wholes];
}

export async function loadTopology(url: string): Promise<Topology> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url}: ${response.status}`);
  return (await response.json()) as Topology;
}
