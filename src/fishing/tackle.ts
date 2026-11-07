import type { SpeciesId } from './rules';

/** Method family a technique belongs to (what the angler says he fishes with). */
export type Group = 'natural' | 'deadbait' | 'soft' | 'finesse' | 'hard';

export type Light = 'day' | 'low' | 'dark';

/**
 * Shore techniques for the three scored predators. HEURISTIC: common angling rules of thumb
 * (presentation speed vs water temperature, depth needed, wind tolerance, light, season) — not measured data.
 * Every effect is shown to the user as a reason, so the advice can be judged.
 */
export interface Technique {
  id: string;
  species: SpeciesId[];
  group: Group;
  /** natural-bait method fished under a float (needed where free angling demands a fixed float) */
  float?: boolean;
  weightG: [number, number];
  /** water depth within casting reach the method needs (m) */
  minDepth: number;
  /** works best at or below this depth reach (shallow methods), null = no upper limit */
  maxDepth: number | null;
  /** presentation speed: slow methods suit cold water, fast ones warm water */
  pace: 'slow' | 'mid' | 'fast';
  /** sustained wind (km/h) above which line control suffers */
  windMax: number;
  /** wind helps (heavy, bottom-contact methods) */
  windOk?: boolean;
  /** light it is made for: 'dark' = night method */
  light?: Light[];
  /** Zurich months with an extra seasonal bonus */
  months?: number[];
  /** natural bait (float/dead bait): relevant for free angling and bait-fish rules */
  natural?: 'worm' | 'deadbait';
}

export const TECHNIQUES: Technique[] = [
  // Egli
  { id: 'e-jig', species: ['egli'], group: 'soft', weightG: [5, 12], minDepth: 2, maxDepth: null, pace: 'mid', windMax: 22, months: [9, 10, 11] },
  { id: 'e-dropshot', species: ['egli'], group: 'finesse', weightG: [7, 14], minDepth: 3, maxDepth: null, pace: 'slow', windMax: 15, months: [11, 12, 1, 2, 3] },
  { id: 'e-carolina', species: ['egli'], group: 'finesse', weightG: [10, 20], minDepth: 2, maxDepth: null, pace: 'slow', windMax: 30, windOk: true },
  { id: 'e-texas', species: ['egli'], group: 'finesse', weightG: [7, 14], minDepth: 1, maxDepth: 8, pace: 'mid', windMax: 20, months: [6, 7, 8, 9] },
  { id: 'e-spinner', species: ['egli'], group: 'hard', weightG: [5, 12], minDepth: 1, maxDepth: 6, pace: 'fast', windMax: 25, light: ['day', 'low'], months: [6, 7, 8, 9] },
  { id: 'e-crank', species: ['egli'], group: 'hard', weightG: [5, 10], minDepth: 1, maxDepth: 5, pace: 'fast', windMax: 22, light: ['day', 'low'], months: [6, 7, 8, 9] },
  { id: 'e-grund', species: ['egli'], group: 'natural', weightG: [10, 25], minDepth: 2, maxDepth: null, pace: 'slow', windMax: 30, windOk: true, natural: 'worm' },
  { id: 'e-pose', species: ['egli'], group: 'natural', weightG: [7, 12], minDepth: 1, maxDepth: null, pace: 'slow', windMax: 15, natural: 'worm', float: true },
  // Zander
  { id: 'z-jig', species: ['zander'], group: 'soft', weightG: [14, 28], minDepth: 4, maxDepth: null, pace: 'mid', windMax: 28, windOk: true, light: ['low', 'dark', 'day'], months: [9, 10, 11] },
  { id: 'z-dropshot', species: ['zander'], group: 'finesse', weightG: [10, 20], minDepth: 4, maxDepth: null, pace: 'slow', windMax: 15, months: [11, 12, 1, 2, 3] },
  { id: 'z-wobbler', species: ['zander'], group: 'hard', weightG: [10, 20], minDepth: 1, maxDepth: 6, pace: 'mid', windMax: 22, light: ['dark', 'low'], months: [6, 7, 8, 9, 10] },
  { id: 'z-deadbait', species: ['zander'], group: 'deadbait', weightG: [15, 30], minDepth: 3, maxDepth: null, pace: 'slow', windMax: 30, windOk: true, light: ['low', 'dark'], natural: 'deadbait' },
  // Hecht
  { id: 'h-shad', species: ['hecht'], group: 'soft', weightG: [15, 30], minDepth: 2, maxDepth: null, pace: 'mid', windMax: 28, windOk: true, light: ['day', 'low'], months: [10, 11, 12, 1] },
  { id: 'h-spinner', species: ['hecht'], group: 'hard', weightG: [12, 30], minDepth: 1, maxDepth: 6, pace: 'fast', windMax: 28, light: ['day', 'low'], months: [5, 6, 7, 8, 9] },
  { id: 'h-jerk', species: ['hecht'], group: 'hard', weightG: [12, 30], minDepth: 1, maxDepth: 6, pace: 'mid', windMax: 22, light: ['day', 'low'], months: [5, 6, 9, 10, 11] },
  { id: 'h-deadbait', species: ['hecht'], group: 'deadbait', weightG: [15, 30], minDepth: 2, maxDepth: null, pace: 'slow', windMax: 25, windOk: true, light: ['day', 'low'], months: [11, 12, 1, 2], natural: 'deadbait' },
];

