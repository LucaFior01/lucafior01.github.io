// Which of many round spots a press means, on maps that draw places as circles.

import type { Point } from "./projection";

export interface Spot {
  id: string;
  middle: Point;
  radius: number;
}

/**
 * Each spot is judged by how far the press is from its middle, against its
 * own radius plus the allowance. So a press just beside a spot counts, and a
 * small spot wins close to it even when it lies on a large one.
 */
export function spotAt([x, y]: Point, spots: readonly Spot[], allowance: number): string | null {
  let found: string | null = null;
  let least = 1;
  for (const { id, middle, radius } of spots) {
    const share = Math.hypot(x - middle[0], y - middle[1]) / (radius + allowance);
    if (share <= least) [found, least] = [id, share];
  }
  return found;
}
