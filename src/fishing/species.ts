import type { LakeId } from './lakes';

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
  lakes: LakeId[];
  scored?: 'egli' | 'zander' | 'hecht';
}

const ZH: LakeId[] = ['zurichsee', 'obersee'];
const ALL: LakeId[] = ['zurichsee', 'obersee', 'zugersee'];

export const SPECIES: Species[] = [
  { id: 'egli', rule: 'Egli', latin: 'Perca fluviatilis', rigs: ['jig', 'dropshot', 'spinner', 'pose'], lakes: ALL, scored: 'egli' },
  { id: 'hecht', rule: 'Hecht', latin: 'Esox lucius', rigs: ['spinner', 'wobbler', 'jig', 'koederfisch'], lakes: ALL, scored: 'hecht' },
  { id: 'zander', rule: 'Zander', latin: 'Sander lucioperca', rigs: ['jig', 'dropshot', 'koederfisch'], lakes: ZH, scored: 'zander' },
  { id: 'felchen', rule: 'Felchen', latin: 'Coregonus spp.', rigs: ['hegene'], lakes: ALL },
  { id: 'forelle', rule: 'Forelle', latin: 'Salmo trutta', rigs: ['spinner', 'wobbler'], lakes: ALL },
  { id: 'seesaibling', rule: 'Seesaibling', latin: 'Salvelinus umbla', rigs: ['hegene', 'spinner'], lakes: ALL },
  { id: 'aesche', rule: 'Äsche', latin: 'Thymallus thymallus', rigs: [], lakes: ZH },
  { id: 'truesche', rule: 'Trüsche', latin: 'Lota lota', rigs: ['grund'], lakes: ALL },
  { id: 'rotauge', rule: 'Rotauge', latin: 'Rutilus rutilus', rigs: ['pose', 'grund'], lakes: ALL },
  { id: 'rotfeder', rule: 'Rotfeder', latin: 'Scardinius erythrophthalmus', rigs: ['pose'], lakes: ALL },
  { id: 'brachsmen', rule: 'Brachsmen', latin: 'Abramis brama', rigs: ['grund', 'pose'], lakes: ALL },
  { id: 'schleie', rule: 'Schleie', latin: 'Tinca tinca', rigs: ['pose', 'grund'], lakes: ALL },
  { id: 'karpfen', rule: 'Karpfen', latin: 'Cyprinus carpio', rigs: ['grund'], lakes: ALL },
  { id: 'alet', rule: 'Alet', latin: 'Squalius cephalus', rigs: ['pose', 'spinner'], lakes: ALL },
  { id: 'hasel', rule: 'Hasel', latin: 'Leuciscus leuciscus', rigs: ['pose'], lakes: ALL },
  { id: 'laube', rule: 'Laube', latin: 'Alburnus alburnus', rigs: ['pose'], lakes: ALL },
  { id: 'kaulbarsch', rule: 'Kaulbarsch', latin: 'Gymnocephalus cernua', rigs: ['dropshot', 'pose'], lakes: ALL },
  { id: 'wels', rule: 'Wels', latin: 'Silurus glanis', rigs: ['koederfisch', 'grund'], lakes: ZH },
  { id: 'barbe', rule: 'Barbe', latin: 'Barbus barbus', rigs: ['grund'], lakes: ZH },
  { id: 'sonnenbarsch', rule: 'Sonnenbarsch', latin: 'Lepomis gibbosus', rigs: ['pose'], lakes: ALL },
];

export const MINOR: Record<LakeId, string[]> = {
  zurichsee: ['Groppe', 'Gründling', 'Elritze', 'Bartgrundel', 'Dreistachliger Stichling', 'Bachneunauge', 'Aal'],
  obersee: ['Groppe', 'Gründling', 'Elritze', 'Bartgrundel', 'Dreistachliger Stichling', 'Bachneunauge', 'Aal'],
  zugersee: ['Gründling', 'Bartgrundel'],
};

export const PRESENCE_SRC: Record<LakeId, 'pr.zh' | 'pr.zg'> = { zurichsee: 'pr.zh', obersee: 'pr.zh', zugersee: 'pr.zg' };

export const RIGS: RigId[] = ['jig', 'dropshot', 'carolina', 'texas', 'spinner', 'wobbler', 'pose', 'grund', 'hegene', 'koederfisch'];
export const speciesForRig = (r: RigId, lake: LakeId) => SPECIES.filter((s) => s.rigs.includes(r) && s.lakes.includes(lake));
