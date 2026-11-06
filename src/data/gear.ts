/**
 * Gear catalogue for the tackle sets. Products: Decathlon Schweiz own brand (Caperlan), names as listed on
 * decathlon.ch; prices in CHF as read on the date below (current price only, no "before" price is shown).
 * Prices change: the app shows the date and the final price is the one at ordering.
 * Pictures are our own drawings of the item type (GearArt), never copies of Decathlon photos.
 * Update: edit prices + PRICES_AS_OF (or replace from a partner product feed once one exists).
 */
export const PRICES_AS_OF = '2026-11-06';
export const SHOP_MIN_CHF = 30;

export type GearKind = 'rod' | 'reel' | 'braid' | 'fluoro' | 'dsweight' | 'hook' | 'softbait' | 'jighead' | 'leader' | 'shadset';
export interface GearItem { id: string; name: string; kind: GearKind; chf: number }

export const GEAR: GearItem[] = [
  { id: 'rod-wxm500-240', name: 'Spinnrute WXM 500 Barsch 2,40 m M/MH 7–30 g', kind: 'rod', chf: 94.9 },
  { id: 'reel-wxm100-2500', name: 'Rolle Spinnfischen WXM 100 2500', kind: 'reel', chf: 29.9 },
  { id: 'braid-tx4', name: 'Multifilschnur TX4 khaki Spinnfischen', kind: 'braid', chf: 10.9 },
  { id: 'braid-tx8', name: 'Multifilschnur TX8 8 Fasern grau Spinnfischen', kind: 'braid', chf: 20.9 },
  { id: 'fluoro-soft', name: 'Angelschnur Fluorocarbon 100 % Soft', kind: 'fluoro', chf: 6.9 },
  { id: 'fluoro-hard', name: 'Angelschnur Fluorocarbon 100 % Hard', kind: 'fluoro', chf: 6.9 },
  { id: 'ds-weights', name: 'Box mit Drop-Shot-Bleien', kind: 'dsweight', chf: 5.9 },
  { id: 'ds-hooks', name: 'Wacky- & Dropshot-Angelhaken, 5er-Pack', kind: 'hook', chf: 5.9 },
  { id: 'jig-box', name: 'TP-Box – Sortiment an Jigköpfen', kind: 'jighead', chf: 9.4 },
  { id: 'jig-mogami-15', name: 'Jigkopf TP Mogami 120 15 g, 2 Stück', kind: 'jighead', chf: 1.9 },
  { id: 'shad-box', name: 'Gummifisch-Box SB S', kind: 'softbait', chf: 12.9 },
  { id: 'shadtex-100', name: 'Gummifisch Shadtex 100', kind: 'softbait', chf: 5.9 },
  { id: 'shadtex-130', name: 'Gummifisch Shadtex 130', kind: 'softbait', chf: 6.9 },
  { id: 'natori', name: 'Set Gummifische montiert Natori SHD 105 / GRB 110', kind: 'shadset', chf: 9.4 },
  { id: 'steel-19', name: 'Stahlvorfach Resifight 19 Wirbel+Snap, 3 Stk.', kind: 'leader', chf: 4.9 },
];
export const gearById = (id: string) => GEAR.find((g) => g.id === id)!;

/** Sets follow the tackle engine's techniques (src/fishing/tackle.ts ids). `base` = rod + reel for the complete version. */
export interface GearSet { id: string; tech: string; items: { id: string; qty: number }[]; base?: { id: string; qty: number }[] }
export const SETS: GearSet[] = [
  { id: 'set-e-dropshot', tech: 'e-dropshot', items: [{ id: 'ds-weights', qty: 1 }, { id: 'ds-hooks', qty: 1 }, { id: 'fluoro-soft', qty: 1 }, { id: 'braid-tx4', qty: 1 }, { id: 'shad-box', qty: 1 }], base: [{ id: 'rod-wxm500-240', qty: 1 }, { id: 'reel-wxm100-2500', qty: 1 }] },
  { id: 'set-e-jig', tech: 'e-jig', items: [{ id: 'jig-box', qty: 1 }, { id: 'shad-box', qty: 1 }, { id: 'fluoro-soft', qty: 1 }, { id: 'braid-tx4', qty: 1 }], base: [{ id: 'rod-wxm500-240', qty: 1 }, { id: 'reel-wxm100-2500', qty: 1 }] },
  { id: 'set-z-jig', tech: 'z-jig', items: [{ id: 'shadtex-100', qty: 2 }, { id: 'jig-box', qty: 1 }, { id: 'fluoro-hard', qty: 1 }, { id: 'braid-tx4', qty: 1 }] },
  { id: 'set-h-shad', tech: 'h-shad', items: [{ id: 'shadtex-130', qty: 1 }, { id: 'natori', qty: 1 }, { id: 'steel-19', qty: 1 }, { id: 'jig-mogami-15', qty: 1 }, { id: 'braid-tx8', qty: 1 }] },
];
export const setForTech = (tech: string) => SETS.find((s) => s.tech === tech) ?? null;
export const lineTotal = (l: { id: string; qty: number }[]) => Math.round(l.reduce((a, x) => a + gearById(x.id).chf * x.qty, 0) * 100) / 100;
export const decathlonSearch = (name: string) => `https://www.decathlon.ch/de/search?Ntt=${encodeURIComponent(`Caperlan ${name}`)}`;
