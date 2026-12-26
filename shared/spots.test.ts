import { describe, expect, it } from "vitest";
import { spotAt } from "./spots";

const spots = [
  { id: "city", middle: [100, 100] as [number, number], radius: 20 },
  { id: "town", middle: [110, 100] as [number, number], radius: 2 },
  { id: "far", middle: [200, 100] as [number, number], radius: 2 },
];

describe("spotAt", () => {
  it("finds a small spot on a large one, and the large one elsewhere", () => {
    expect(spotAt([110, 100], spots, 5)).toBe("town");
    expect(spotAt([112, 101], spots, 5)).toBe("town");
    expect(spotAt([100, 100], spots, 5)).toBe("city");
    expect(spotAt([85, 100], spots, 5)).toBe("city");
  });

  it("does not depend on the order", () => {
    expect(spotAt([110, 100], [...spots].reverse(), 5)).toBe("town");
  });

  it("counts a press just inside the allowance, and not one just outside", () => {
    expect(spotAt([206.9, 100], spots, 5)).toBe("far");
    expect(spotAt([207.1, 100], spots, 5)).toBeNull();
  });

  it("finds nothing far from everything", () => {
    expect(spotAt([500, 500], spots, 5)).toBeNull();
    expect(spotAt([0, 0], [], 5)).toBeNull();
  });
});
