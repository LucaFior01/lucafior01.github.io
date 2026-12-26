// The page's files: one with the stations and which one each town uses, and one
// per province with the journeys that start there.

/** data/stations.json. Towns are numbered in the order of ISTAT's codes. */
export interface Data {
  day: string;
  change: number; // minutes allowed between two trains
  trains: number;
  buses: number;
  /** Name, longitude, latitude, its town and its province's code. */
  stations: [string, number, number, number, number][];
  /** The station each town uses, or -1. */
  station: number[];
  /** Kilometres from the town to that station, 0 when it is the town's own. */
  away: number[];
  /** People living in each town at the end of 2021. */
  residents: number[];
  provinces: Record<string, string>;
  /** Towns with a railway whose timetable is missing, with the number of the line. */
  withoutData: Record<string, number>;
  lines: { en: string; it: string }[];
}

export interface Journey {
  minutes: number;
  changes: number;
  /** One of its trains is replaced by a bus. */
  bus: boolean;
}

const NONE = 0xffff;
const EARTH = 6371; // its radius in kilometres

export function at<T>(list: ArrayLike<T>, index: number): T {
  const value = list[index];
  if (value === undefined) throw new Error(`Nothing at ${index}`);
  return value;
}

/** Eleven bits of minutes, four of changes, one for the bus (pipeline/traintime/export.py). */
export function unpack(value: number): Journey | null {
  return value === NONE ? null : { minutes: value & 2047, changes: (value >> 11) & 15, bus: value >> 15 === 1 };
}

/** The journeys from one station to every other, out of its province's file. */
export function journeysFrom(data: Data, start: number, file: ArrayBuffer): (Journey | null)[] {
  const province = at(data.stations, start)[4];
  let row = 0;
  for (let station = 0; station < start; station += 1) if (at(data.stations, station)[4] === province) row += 1;
  const count = data.stations.length;
  // The file holds differences, from the row above and then from the number to
  // the left, so everything up to this row is added up again.
  const view = new DataView(file);
  const values = new Uint16Array(count); // wraps around at 65,536, as the writing did
  for (let above = 0; above <= row; above += 1) {
    let difference = 0;
    for (let station = 0; station < count; station += 1) {
      difference += view.getUint16((above * count + station) * 2, true); // little-endian on every computer
      values[station] = at(values, station) + difference;
    }
  }
  return Array.from(values, unpack);
}

/** Kilometres in a straight line. */
export function kilometres([, lonA, latA]: readonly [string, number, number, ...unknown[]], [, lonB, latB]: readonly [string, number, number, ...unknown[]]): number {
  const [x1, y1, x2, y2] = [lonA, latA, lonB, latB].map((degrees) => (degrees * Math.PI) / 180) as [number, number, number, number];
  const half = Math.sin((y2 - y1) / 2) ** 2 + Math.cos(y1) * Math.cos(y2) * Math.sin((x2 - x1) / 2) ** 2;
  return 2 * EARTH * Math.asin(Math.sqrt(half));
}

/** 215 minutes are "3 h 35 min". The same in both languages. */
export function duration(minutes: number): string {
  const [hours, rest] = [Math.floor(minutes / 60), Math.round(minutes % 60)];
  if (hours === 0) return `${rest} min`;
  return rest === 0 ? `${hours} h` : `${hours} h ${rest} min`;
}
