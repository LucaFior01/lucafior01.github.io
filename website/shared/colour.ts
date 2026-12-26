// Colour scales, in light and dark. The two-sided scale is ColorBrewer's PuOr,
// which stays readable with the common forms of colour blindness.

import { interpolateLab, piecewise } from "d3-interpolate";

export type Theme = "light" | "dark";
export type Scale = (value: number) => string;

const ORANGE: Record<Theme, string[]> = {
  light: ["#ece6da", "#f6c88f", "#e08214", "#b35806", "#7f3b08"],
  dark: ["#2c3139", "#6e4125", "#b5652a", "#eb9646", "#ffc98a"],
};
const PURPLE: Record<Theme, string[]> = {
  light: ["#ece6da", "#d0c9e6", "#998ec3", "#5e3c99", "#2d004b"],
  dark: ["#2c3139", "#463f74", "#7466ba", "#aa9df1", "#ded6ff"],
};

const clamp = (t: number): number => Math.max(0, Math.min(1, t));

/**
 * Two-sided: orange below `middle`, neutral at it, purple above. Each side
 * runs over its own range, so draw the legend with `barLegend`, which is to
 * scale. Values beyond the ends take the end's colour.
 */
export function twoSided([low, middle, high]: [number, number, number], theme: Theme): Scale {
  if (!(low < middle && middle < high)) throw new Error("A two-sided scale needs low < middle < high");
  const below = piecewise(interpolateLab, ORANGE[theme]);
  const above = piecewise(interpolateLab, PURPLE[theme]);
  return (value) =>
    value < middle ? below(clamp((middle - value) / (middle - low))) : above(clamp((value - middle) / (high - middle)));
}

/** One-sided: from neutral at `low` to the strongest colour at `high`. */
export function oneSided([low, high]: [number, number], theme: Theme, hue: "orange" | "purple" = "purple"): Scale {
  if (!(low < high)) throw new Error("A scale needs low < high");
  const ramp = piecewise(interpolateLab, (hue === "orange" ? ORANGE : PURPLE)[theme]);
  // Start a little in, so the lowest value is not mistaken for the neutral ground.
  return (value) => ramp(0.12 + 0.88 * clamp((value - low) / (high - low)));
}

/** Hues for categories, from Okabe and Ito's set for colour-blind readers, adjusted for each theme. */
const HUES: Record<Theme, string[]> = {
  light: ["#c44e00", "#0067a8", "#00805f", "#a8457f", "#a87900", "#2f93c9", "#5b4a9c", "#5f6368"],
  dark: ["#ff8a4a", "#4aa8ea", "#35c49b", "#e78bbd", "#e8bd45", "#8fd0f5", "#a99bf0", "#a7abb1"],
};
export const HUE_COUNT = HUES.light.length;

/** A category's colour, from pale (strength 0) to full (strength 1). */
export function hue(index: number, theme: Theme, strength = 1): string {
  const full = HUES[theme][((index % HUE_COUNT) + HUE_COUNT) % HUE_COUNT] ?? "#888888";
  const ground = theme === "light" ? "#f0eae0" : "#23282f";
  return interpolateLab(ground, full)(0.25 + 0.75 * clamp(strength));
}
