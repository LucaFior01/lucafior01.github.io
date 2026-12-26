// Where names go on the map, so that they don't cover each other.

import type { Frame, Point } from "../website/shared/projection";

const HEIGHT = 16; // of a name, in pixels

/** Left, top, right, bottom. */
export type Area = readonly [number, number, number, number];

const overlap = (a: Area, b: Area): boolean => a[0] < b[2] && a[2] > b[0] && a[1] < b[3] && a[3] > b[1];

/**
 * Where to write a name of this width next to a place: its left end and the
 * middle of its height. Right, left, above or below, the first that is on
 * the map and free, or null.
 */
export function beside([x, y]: Point, gap: number, width: number, taken: readonly Area[], frame: Frame): Point | null {
  const sides: Point[] = [
    [x + gap, y],
    [x - gap - width, y],
    [x - width / 2, y - gap - HEIGHT / 2],
    [x - width / 2, y + gap + HEIGHT / 2],
  ];
  return (
    sides.find(([left, middle]) => {
      const area: Area = [left, middle - HEIGHT / 2, left + width, middle + HEIGHT / 2];
      return left >= 0 && area[2] <= frame.width && area[1] >= 0 && area[3] <= frame.height && !taken.some((other) => overlap(other, area));
    }) ?? null
  );
}
