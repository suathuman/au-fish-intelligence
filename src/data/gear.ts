/**
 * Gear catalogue for the tackle sets. Products: Decathlon Schweiz own brand (Caperlan), names as listed on
 * decathlon.ch; prices in CHF as read on the date below (current price only, no "before" price is shown).
 * Prices change: the app shows the date and the final price is the one at ordering.
 * Pictures show the item type (our Artlist illustrations or GearArt drawings, labelled 'Symbolbild'), never copies of Decathlon photos.
 * Checked 2026-11-10: all 15 names, product pages and current prices match decathlon.ch.
 * Update: edit prices + PRICES_AS_OF (or replace from a partner product feed once one exists).
 */
export const PRICES_AS_OF = '2026-11-10';
export const SHOP_MIN_CHF = 30;

export type GearKind = 'rod' | 'reel' | 'braid' | 'fluoro' | 'dsweight' | 'hook' | 'softbait' | 'jighead' | 'leader' | 'shadset';
/** path = product page on decathlon.ch/de/p/… (checked against the exact product name, so the link opens the right item). */
export interface GearItem { id: string; name: string; kind: GearKind; chf: number; path: string }

export const GEAR: GearItem[] = [
  { id: 'rod-wxm500-240', name: 'Spinnrute WXM 500 Barsch 2,40 m M/MH 7–30 g', kind: 'rod', chf: 94.9, path: 'spinnrute-wxm-500-barsch-2-40-m-m-mh-7-30-g/377191/m8982647' },
  { id: 'reel-wxm100-2500', name: 'Rolle Spinnfischen WXM 100 2500', kind: 'reel', chf: 29.9, path: 'rolle-spinnfischen-wxm-100-2500/345242/m8784314' },
  { id: 'braid-tx4', name: 'Multifilschnur TX4 khaki Spinnfischen', kind: 'braid', chf: 10.9, path: 'multifilschnur-tx4-khaki-spinnfischen/362170/c109m8933473' },
  { id: 'braid-tx8', name: 'Multifilschnur TX8 8 Fasern grau Spinnfischen', kind: 'braid', chf: 20.9, path: 'multifilschnur-tx8-8-fasern-grau-spinnfischen/363453/c3m8938594' },
  { id: 'fluoro-soft', name: 'Angelschnur Fluorocarbon 100 % Soft', kind: 'fluoro', chf: 6.9, path: 'angelschnur-fluorocarbon-100-percent-soft/376353/m8978545' },
  { id: 'fluoro-hard', name: 'Angelschnur Fluorocarbon 100 % Hard', kind: 'fluoro', chf: 6.9, path: 'angelschnur-fluorocarbon-100-percent-hard/374997/m8978543' },
  { id: 'ds-weights', name: 'Box mit Drop-Shot-Bleien', kind: 'dsweight', chf: 5.9, path: 'box-mit-drop-shot-bleien-fur-deine-drop-shot-montage/377094/m8982337' },
  { id: 'ds-hooks', name: 'Wacky- & Dropshot-Angelhaken, 5er-Pack', kind: 'hook', chf: 5.9, path: 'wacky-and-dropshot-angelhaken-zum-raubfischangeln-im-5er-pack/357912/m8911971' },
  { id: 'jig-box', name: 'TP-Box – Sortiment an Jigköpfen', kind: 'jighead', chf: 9.4, path: 'tp-box-sortiment-an-jigkopfen-fur-das-angeln-mit-gummikodern/373836/m8970187' },
  { id: 'jig-mogami-15', name: 'Jigkopf TP Mogami 120 15 g, 2 Stück', kind: 'jighead', chf: 1.9, path: 'jigkopf-tp-mogami-120-15-g-2-stuck/345728/c375m8796109' },
  { id: 'shad-box', name: 'Gummifisch-Box SB S', kind: 'softbait', chf: 12.9, path: 'gummifisch-box-sb-s/350225/c255m8832012' },
  { id: 'shadtex-100', name: 'Gummifisch Shadtex 100', kind: 'softbait', chf: 5.9, path: 'gummifisch-shadtex-100/327832/c131c13m8601772' },
  { id: 'shadtex-130', name: 'Gummifisch Shadtex 130', kind: 'softbait', chf: 6.9, path: 'gummifisch-shadtex-130/327789/c131c13m8601773' },
  { id: 'natori', name: 'Set Gummifische montiert Natori SHD 105 / GRB 110', kind: 'shadset', chf: 9.4, path: 'set-gummifische-montiert-natori-shd-105-grb-110-rtc/338972/c4c263c27m8737466' },
  { id: 'steel-19', name: 'Stahlvorfach Resifight 19 Wirbel+Snap, 3 Stk.', kind: 'leader', chf: 4.9, path: 'stahlvorfach-resifight-19-wirbel-snap-3-stk/13177/c71c344m8302025' },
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
export const productUrl = (g: GearItem) => `https://www.decathlon.ch/de/p/${g.path}`;
