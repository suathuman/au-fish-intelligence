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

export interface Technique {
  id: string;
  nameTr: string;
  species: SpeciesId[];
  rodId: string;
  weightG: [number, number];
  setup: string;
  retrieve: string;
  notes?: string;
}

/** Heuristic setups (fishing knowledge, not measured data). Weights clamped to rod casting range. */
export const TECHNIQUES: Technique[] = [
  { id: 'egli-jig', nameTr: 'Jig (Egli)', species: ['egli'], rodId: 'bigl-perch', weightG: [5, 10], setup: '5–7 cm shad, jig kafası #2–1/0', retrieve: 'Dipte kısa zıplatmalar, 2–3 sn bekle' },
  { id: 'dropshot', nameTr: 'Dropshot', species: ['egli', 'zander'], rodId: 'bigl-perch', weightG: [7, 14], setup: 'Fluoro leader 0.22–0.25, kanca #4–#1, köstek 20–40 cm', retrieve: 'Kurşun dipte, yemi yerinde titret; yavaş sürükle' },
  { id: 'carolina', nameTr: 'Carolina rig', species: ['egli', 'zander'], rodId: 'bigl-perch', weightG: [10, 20], setup: 'Mermi kurşun + boncuk + fırdöndü, 60–100 cm leader', retrieve: 'Dipte yavaş sürükle, duraklat' },
  { id: 'texas', nameTr: 'Texas rig', species: ['egli', 'zander'], rodId: 'bigl-perch', weightG: [7, 14], setup: 'Offset kanca, mermi kurşun, weedless', retrieve: 'Taş/yosun kenarında zıplat' },
  { id: 'zander-jig', nameTr: 'Ağır jig (Zander)', species: ['zander'], rodId: 'caperlan-wxm500', weightG: [14, 28], setup: '10–12 cm shad, jig kafası 14–28 g', retrieve: 'Dip temaslı adım adım (Faulen), vuruş düşüşte gelir' },
  { id: 'pike-lure', nameTr: 'Turna yemi', species: ['hecht'], rodId: 'caperlan-wxm500', weightG: [12, 30], setup: 'Çelik/titanyum tel leader (≥ 7 kg) ZORUNLU; spinner, kaşık, 10–15 cm shad/jerk', retrieve: 'Kıyı yosun kenarında değişken hızlı çekiş' },
];

export const rodById = (id: string) => RODS.find((r) => r.id === id)!;

export function techniqueFitsRod(t: Technique): boolean {
  const r = rodById(t.rodId);
  return t.weightG[0] >= r.castMinG - 2 && t.weightG[1] <= r.castMaxG;
}
