import type { SpeciesId } from './rules';

export interface Rod {
  id: string;
  name: string;
  lengthM: number;
  castMinG: number;
  castMaxG: number;
  details: string[];
  bestFor: string[];
}

/** Owner-supplied tackle (the user's own rods). */
export const RODS: Rod[] = [
  {
    id: 'bigl-perch',
    name: 'Big L Solution Start Combo Perch',
    lengthM: 2.1,
    castMinG: 7,
    castMaxG: 25,
    details: ['40T Toray karbon', '2000 makara, 6 kg drag, 5+1 rulman', '8 örgü 0.14 mm ip'],
    bestFor: ['Egli jig', 'Dropshot', 'Carolina', 'Texas', 'Hafif Zander jig'],
  },
  {
    id: 'caperlan-wxm500',
    name: 'Caperlan WXM 500',
    lengthM: 2.4,
    castMinG: 10,
    castMaxG: 30,
    details: ['30T + 24T karbon, Moderate Fast', '10 Seaguide halka, VSS gövde', '4000 makara, 9 kg drag, 3+1 rulman, 5.2:1'],
    bestFor: ['Ağır jig', 'Zander', 'Hecht yemleri (çelik tel şart)'],
  },
];

export type Light = 'day' | 'low' | 'dark';

/**
 * Shore techniques for the three scored predators. HEURISTIC: common angling rules of thumb
 * (presentation speed vs water temperature, depth needed, wind tolerance, light, season) — not measured data.
 * Every effect is shown to the user as a reason, so the advice can be judged.
 */
export interface Technique {
  id: string;
  species: SpeciesId[];
  rodId: string;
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
  { id: 'e-jig', species: ['egli'], rodId: 'bigl-perch', weightG: [5, 12], minDepth: 2, maxDepth: null, pace: 'mid', windMax: 22, months: [9, 10, 11] },
  { id: 'e-dropshot', species: ['egli'], rodId: 'bigl-perch', weightG: [7, 14], minDepth: 3, maxDepth: null, pace: 'slow', windMax: 15, months: [11, 12, 1, 2, 3] },
  { id: 'e-carolina', species: ['egli'], rodId: 'bigl-perch', weightG: [10, 20], minDepth: 2, maxDepth: null, pace: 'slow', windMax: 30, windOk: true },
  { id: 'e-texas', species: ['egli'], rodId: 'bigl-perch', weightG: [7, 14], minDepth: 1, maxDepth: 8, pace: 'mid', windMax: 20, months: [6, 7, 8, 9] },
  { id: 'e-spinner', species: ['egli'], rodId: 'bigl-perch', weightG: [5, 12], minDepth: 1, maxDepth: 6, pace: 'fast', windMax: 25, light: ['day', 'low'], months: [6, 7, 8, 9] },
  { id: 'e-crank', species: ['egli'], rodId: 'bigl-perch', weightG: [5, 10], minDepth: 1, maxDepth: 5, pace: 'fast', windMax: 22, light: ['day', 'low'], months: [6, 7, 8, 9] },
  { id: 'e-pose', species: ['egli'], rodId: 'bigl-perch', weightG: [7, 12], minDepth: 1, maxDepth: null, pace: 'slow', windMax: 15, natural: 'worm' },
  // Zander
  { id: 'z-jig', species: ['zander'], rodId: 'caperlan-wxm500', weightG: [14, 28], minDepth: 4, maxDepth: null, pace: 'mid', windMax: 28, windOk: true, light: ['low', 'dark', 'day'], months: [9, 10, 11] },
  { id: 'z-dropshot', species: ['zander'], rodId: 'bigl-perch', weightG: [10, 20], minDepth: 4, maxDepth: null, pace: 'slow', windMax: 15, months: [11, 12, 1, 2, 3] },
  { id: 'z-wobbler', species: ['zander'], rodId: 'caperlan-wxm500', weightG: [10, 20], minDepth: 1, maxDepth: 6, pace: 'mid', windMax: 22, light: ['dark', 'low'], months: [6, 7, 8, 9, 10] },
  { id: 'z-deadbait', species: ['zander'], rodId: 'caperlan-wxm500', weightG: [15, 30], minDepth: 3, maxDepth: null, pace: 'slow', windMax: 30, windOk: true, light: ['low', 'dark'], natural: 'deadbait' },
  // Hecht
  { id: 'h-shad', species: ['hecht'], rodId: 'caperlan-wxm500', weightG: [15, 30], minDepth: 2, maxDepth: null, pace: 'mid', windMax: 28, windOk: true, light: ['day', 'low'], months: [10, 11, 12, 1] },
  { id: 'h-spinner', species: ['hecht'], rodId: 'caperlan-wxm500', weightG: [12, 30], minDepth: 1, maxDepth: 6, pace: 'fast', windMax: 28, light: ['day', 'low'], months: [5, 6, 7, 8, 9] },
  { id: 'h-jerk', species: ['hecht'], rodId: 'caperlan-wxm500', weightG: [12, 30], minDepth: 1, maxDepth: 6, pace: 'mid', windMax: 22, light: ['day', 'low'], months: [5, 6, 9, 10, 11] },
  { id: 'h-deadbait', species: ['hecht'], rodId: 'caperlan-wxm500', weightG: [15, 30], minDepth: 2, maxDepth: null, pace: 'slow', windMax: 25, windOk: true, light: ['day', 'low'], months: [11, 12, 1, 2], natural: 'deadbait' },
];

export const rodById = (id: string) => RODS.find((r) => r.id === id)!;

export function techniqueFitsRod(t: Technique): boolean {
  const r = rodById(t.rodId);
  return t.weightG[0] >= r.castMinG - 2 && t.weightG[1] <= r.castMaxG;
}
