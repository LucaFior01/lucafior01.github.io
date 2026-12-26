// What the page loads (data/towns.json, made by pipeline/) and the questions it asks of it.

export interface Step {
  /** An area joins another when at least this share of its commuters work there. */
  threshold: number;
  /** Share of commuters who live and work in the same area. */
  inside: number;
  /** Share of towns, and of commuters, grouped with a province that isn't theirs. */
  moved: [number, number];
  /** Share of commuters in the best match with ISTAT's own areas. */
  likeIstat: number;
  /** For each town, its area. For each area: its main town, colour, main province and share staying. */
  area: number[];
  main: number[];
  colour: number[];
  province: number[];
  areaInside: number[];
  /** Share of towns that often change area when the flows are altered a little. */
  unsteady: number;
  /** Near-ties: town, the other area, commuters to the rest of its own area, commuters to the other. */
  ties: [town: number, other: number, own: number, rival: number][];
}

export interface Data {
  provinces: [code: string, name: string][];
  provinceInside: number[];
  allProvincesInside: number;
  istat: number[];
  istatNames: string[];
  allIstatInside: number;
  commuters: number[];
  jobs: number[];
  stay: number[];
  /** For each town, up to five others most people go to: town, people, town, people... */
  to: number[][];
  /** For each town, up to five others most people come from, in the same form. */
  from: number[][];
  /** From the highest threshold to the lowest. Areas only join along the way. */
  steps: Step[];
}

export const at = <T>(list: readonly T[], index: number): T => {
  const item = list[index];
  if (item === undefined) throw new Error(`Nothing at ${index}`);
  return item;
};

/** Town codes start with their province's: 048017 is in 048. */
export const provinceOf = (code: string): string => code.slice(0, 3);

/** Is this town grouped with a province that isn't its own? */
export function hasMoved(data: Data, step: Step, code: string, town: number): boolean {
  return at(data.provinces, at(step.province, at(step.area, town)))[0] !== provinceOf(code);
}

export interface AreaFacts {
  area: number;
  main: number;
  towns: number;
  commuters: number;
  inside: number;
  province: string;
}

export function areaOf(data: Data, step: Step, town: number): AreaFacts {
  const area = at(step.area, town);
  let [towns, commuters] = [0, 0];
  step.area.forEach((other, index) => {
    if (other !== area) return;
    towns += 1;
    commuters += at(data.commuters, index);
  });
  return { area, main: at(step.main, area), towns, commuters, inside: at(step.areaInside, area), province: at(data.provinces, at(step.province, area))[0] };
}

/** The areas of the first step that make up this area, from the largest, by main town. */
export function centresIn(data: Data, step: Step, area: number): number[] {
  // Areas are numbered from the largest, so their main towns come in that order.
  return at(data.steps, 0).main.filter((town) => at(step.area, town) === area);
}

/** Who comes to work in a town from elsewhere: all of them, and the five most common origins. */
export function arrivals(data: Data, town: number): { people: number; from: Destination[] } {
  const people = at(data.jobs, town) - at(data.stay, town);
  const from = at(data.from, town);
  return { people, from: Array.from({ length: from.length / 2 }, (_, k) => ({ town: at(from, 2 * k), share: at(from, 2 * k + 1) / people })) };
}

export interface Destination {
  town: number;
  share: number;
}

/** Where a town's commuters work: the town itself and the five most common others, from the largest. */
export function destinations(data: Data, town: number): Destination[] {
  const all = at(data.commuters, town);
  const to = at(data.to, town);
  const others = Array.from({ length: to.length / 2 }, (_, k) => ({ town: at(to, 2 * k), share: at(to, 2 * k + 1) / all }));
  return [{ town, share: at(data.stay, town) / all }, ...others].sort((a, b) => b.share - a.share);
}
