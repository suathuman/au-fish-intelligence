import { TECHNIQUES } from './tackle';
import { PRESENCE, lakeById, LAKES, type LakeId } from './lakes';

/**
 * Angling-relevant fish species per lake.
 * Presence sources:
 *  - Zürichsee/Obersee: Eawag Projet Lac, Schlussbericht Zürichsee (22.12.2017), Tabelle 4-4 (41 species documented for the whole lake).
 *  - Zugersee: Eawag Projet Lac, Bericht Zugersee (29.10.2015), Tabelle 4-1 (species caught in the 2013 survey).
 * Small non-target species (Groppe, Gründling, Elritze, Bartgrundel, Stichling, Bachneunauge) are listed separately.
 */
export type RigId = 'jig' | 'dropshot' | 'carolina' | 'texas' | 'spinner' | 'wobbler' | 'pose' | 'grund' | 'hegene' | 'koederfisch';

export interface Species {
  id: string;           // photo + text key
  rule: string;         // name used in lake rule tables
  latin: string;
  rigs: RigId[];
  scored?: import('./rules').SpeciesId;
}


export const SPECIES: Species[] = [
  { id: 'egli', rule: 'Egli', latin: 'Perca fluviatilis', rigs: ['jig', 'dropshot', 'spinner', 'pose'], scored: 'egli' },
  { id: 'hecht', rule: 'Hecht', latin: 'Esox lucius', rigs: ['spinner', 'wobbler', 'jig', 'koederfisch'], scored: 'hecht' },
  { id: 'zander', rule: 'Zander', latin: 'Sander lucioperca', rigs: ['jig', 'dropshot', 'koederfisch'], scored: 'zander' },
  { id: 'felchen', rule: 'Felchen', latin: 'Coregonus spp.', rigs: ['hegene'], scored: 'felchen' },
  { id: 'forelle', rule: 'Forelle', latin: 'Salmo trutta', rigs: ['spinner', 'wobbler', 'jig'], scored: 'forelle' },
  { id: 'seesaibling', rule: 'Seesaibling', latin: 'Salvelinus umbla', rigs: ['hegene', 'spinner'] },
  { id: 'aesche', rule: 'Äsche', latin: 'Thymallus thymallus', rigs: [] },
  { id: 'truesche', rule: 'Trüsche', latin: 'Lota lota', rigs: ['grund', 'pose'], scored: 'truesche' },
  { id: 'rotauge', rule: 'Rotauge', latin: 'Rutilus rutilus', rigs: ['pose', 'grund'], scored: 'rotauge' },
  { id: 'rotfeder', rule: 'Rotfeder', latin: 'Scardinius erythrophthalmus', rigs: ['pose'] },
  { id: 'brachsmen', rule: 'Brachsmen', latin: 'Abramis brama', rigs: ['grund', 'pose'] },
  { id: 'schleie', rule: 'Schleie', latin: 'Tinca tinca', rigs: ['pose', 'grund'] },
  { id: 'karpfen', rule: 'Karpfen', latin: 'Cyprinus carpio', rigs: ['grund'], scored: 'karpfen' },
  { id: 'alet', rule: 'Alet', latin: 'Squalius cephalus', rigs: ['pose', 'spinner'], scored: 'alet' },
  { id: 'hasel', rule: 'Hasel', latin: 'Leuciscus leuciscus', rigs: ['pose'] },
  { id: 'laube', rule: 'Laube', latin: 'Alburnus alburnus', rigs: ['pose'] },
  { id: 'kaulbarsch', rule: 'Kaulbarsch', latin: 'Gymnocephalus cernua', rigs: ['dropshot', 'pose'] },
  { id: 'wels', rule: 'Wels', latin: 'Silurus glanis', rigs: ['koederfisch', 'grund'], scored: 'wels' },
  { id: 'barbe', rule: 'Barbe', latin: 'Barbus barbus', rigs: ['grund'] },
  { id: 'sonnenbarsch', rule: 'Sonnenbarsch', latin: 'Lepomis gibbosus', rigs: ['pose'] },
];

/** Survey names → our species ids (Projet Lac uses e.g. "Egli (Flussbarsch)", "Brachse", "Coregonen"). */
const ALIAS: Record<string, string> = { Brachse: 'Brachsmen', Coregonen: 'Felchen', Brienzlig: 'Felchen', Balchen: 'Felchen', 'Felchen/Albeli': 'Felchen', Flussbarsch: 'Egli' };
const norm = (de: string) => { const w = de.split(/[\s(,]/)[0]; return ALIAS[w] ?? w; };

export type PresenceStatus = 'caught' | 'listed' | 'rules';
export interface LakeSpecies extends Species { status: PresenceStatus; n: number | null }

/**
 * Species for a lake:
 * - lakes with an Eawag Projet Lac report in the app: exactly the species the report lists ("caught" in the survey or only "listed");
 * - other lakes with rules: species that the cantonal rules regulate (presence NOT verified);
 * - otherwise empty.
 */
export function speciesInLake(lakeId: LakeId | null): { list: LakeSpecies[]; verified: boolean; minor: string[] } {
  if (!lakeId) return { list: [], verified: false, minor: [] };
  const pr = PRESENCE[lakeId];
  if (pr) {
    const list: LakeSpecies[] = [], used = new Set<string>(), minor: string[] = [];
    for (const p of pr.species) {
      const sp = SPECIES.find((x) => x.rule === norm(p.de));
      if (!sp) { if (!minor.includes(p.de)) minor.push(p.de.replace(/\s*\(.*\)/, '')); continue; }
      const status: PresenceStatus = p.survey === false ? 'listed' : 'caught';
      const prev = list.find((x) => x.id === sp.id);
      if (prev) { if (status === 'caught') prev.status = 'caught'; prev.n = (prev.n ?? 0) + (p.n ?? 0) || prev.n; continue; }
      used.add(sp.id);
      list.push({ ...sp, status, n: p.n });
    }
    list.sort((a, b) => SPECIES.indexOf(SPECIES.find((x) => x.id === a.id)!) - SPECIES.indexOf(SPECIES.find((x) => x.id === b.id)!));
    return { list, verified: true, minor };
  }
  if (!LAKES.some((l) => l.id === lakeId)) return { list: [], verified: false, minor: [] };
  const rules = lakeById(lakeId).rules;
  return { list: SPECIES.filter((s) => rules.some((r) => r.species === s.rule && !r.protectedAllYear)).map((s) => ({ ...s, status: 'rules' as const, n: null })), verified: false, minor: [] };
}

export const RIGS: RigId[] = ['jig', 'dropshot', 'carolina', 'texas', 'spinner', 'wobbler', 'pose', 'grund', 'hegene', 'koederfisch'];
/** Rigs of a species: its list here plus every rig its scored techniques use (tackle.ts), so both views agree. */
const rigsOf = (s: Species) => (s.scored ? [...new Set([...s.rigs, ...TECHNIQUES.filter((x) => x.species.includes(s.scored!)).map((x) => x.rig)])] : s.rigs);
export const speciesForRig = (r: RigId, lake: LakeId | null) => { const { list } = speciesInLake(lake); return (list.length ? list : SPECIES).filter((s) => rigsOf(s).includes(r)); };

/**
 * Scored species to show for a lake: verified survey → only species actually caught there; rules-only lakes → species the
 * rules regulate; no data → perch + pike. Always in the app's standard order (predators first).
 */
export function scoredInLake(lakeId: LakeId | null): import('./rules').SpeciesId[] {
  const ORDER: import('./rules').SpeciesId[] = ['egli', 'zander', 'hecht', 'forelle', 'felchen', 'alet', 'rotauge', 'karpfen', 'wels', 'truesche'];
  const { list, verified } = speciesInLake(lakeId);
  const ok = ORDER.filter((sp) => list.some((x) => x.scored === sp && (verified ? x.status === 'caught' : true)));
  return ok.length ? ok : ['egli', 'hecht'];
}
