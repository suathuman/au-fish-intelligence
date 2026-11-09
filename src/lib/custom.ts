import { useEffect, useState } from 'react';
import type { RigId } from '../fishing/species';
import { hourBin } from './patterns';

/**
 * "Mein Bisszyt": what the angler may shape himself — deliberately a few building blocks, not everything.
 * Fixed for everyone (not customisable): how the bite index is computed, storm/safety warnings, legal rules,
 * the score card at the top. Stored on this phone only.
 */
export type BlockId = 'today' | 'target' | 'bite' | 'depth' | 'temp' | 'tasks' | 'hourly' | 'spots';
export const BLOCKS: BlockId[] = ['today', 'target', 'bite', 'depth', 'temp', 'tasks', 'hourly', 'spots'];
export type StartTab = 'panel' | 'tahmin' | 'balik' | 'harita';
export const START_TABS: StartTab[] = ['panel', 'tahmin', 'balik', 'harita'];
/** time slots = patterns.hourBin: 0 early (<8), 1 morning (8–11), 2 midday (11–15), 3 afternoon (15–18), 4 evening (≥18) */
export const SLOTS = [0, 1, 2, 3, 4] as const;
const RIG_IDS: RigId[] = ['jig', 'dropshot', 'carolina', 'texas', 'spinner', 'wobbler', 'pose', 'grund', 'hegene', 'koederfisch'];

export interface Custom {
  order: BlockId[];
  hidden: BlockId[];
  /** preferred fishing time slots; empty = no preference */
  win: number[];
  /** rigs in the angler's tackle box; empty = not set (all considered) */
  kit: RigId[];
  start: StartTab;
  /** one earned badge shown next to the name */
  badge: string | null;
  /** the customise hint was seen / dismissed */
  seen: boolean;
}

const KEY = 'aufish:custom';
const EVT = 'aufish-custom';
export const defaults = (): Custom => ({ order: [...BLOCKS], hidden: [], win: [], kit: [], start: 'panel', badge: null, seen: false });

/** Accept only known values; unknown or missing blocks are appended in default order (new blocks appear for old settings). */
export function sanitize(x: unknown): Custom {
  const d = defaults();
  if (!x || typeof x !== 'object') return d;
  const a = x as Partial<Record<keyof Custom, unknown>>;
  const arr = (v: unknown) => (Array.isArray(v) ? v : []);
  const order = [...new Set(arr(a.order).filter((b): b is BlockId => BLOCKS.includes(b as BlockId)))];
  for (const b of BLOCKS) if (!order.includes(b)) order.push(b);
  return {
    order,
    hidden: [...new Set(arr(a.hidden).filter((b): b is BlockId => BLOCKS.includes(b as BlockId)))],
    win: [...new Set(arr(a.win).filter((n): n is number => Number.isInteger(n) && n >= 0 && n <= 4))].sort(),
    kit: [...new Set(arr(a.kit).filter((r): r is RigId => RIG_IDS.includes(r as RigId)))],
    start: START_TABS.includes(a.start as StartTab) ? (a.start as StartTab) : 'panel',
    badge: typeof a.badge === 'string' && a.badge.length <= 20 ? a.badge : null,
    seen: a.seen === true,
  };
}

const read = (): Custom => { try { return sanitize(JSON.parse(localStorage.getItem(KEY) ?? 'null')); } catch { return defaults(); } };
let mem = read();
const save = (c: Custom) => { mem = sanitize(c); try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* memory only */ } window.dispatchEvent(new Event(EVT)); };

export const getCustom = () => mem;
export const setCustom = (p: Partial<Custom>) => save({ ...mem, ...p, seen: true });
export const markSeen = () => save({ ...mem, seen: true });
export const resetCustom = () => save({ ...defaults(), seen: true });
export const isCustomised = (c: Custom) => JSON.stringify({ ...c, seen: false }) !== JSON.stringify(defaults());

/** Move a block one place up (-1) or down (+1). */
export const moveBlock = (order: BlockId[], id: BlockId, dir: -1 | 1): BlockId[] => {
  const i = order.indexOf(id), j = i + dir;
  if (i < 0 || j < 0 || j >= order.length) return order;
  const o = [...order]; [o[i], o[j]] = [o[j]!, o[i]!]; return o;
};
export const toggle = <T,>(list: T[], v: T): T[] => (list.includes(v) ? list.filter((x) => x !== v) : [...list, v]);

/** Is this instant inside the angler's preferred slots (true when none are set)? */
export const inWindow = (win: number[], zurichHour: number) => !win.length || win.includes(hourBin(zurichHour));

export function useCustom() {
  const [c, setC] = useState(mem);
  useEffect(() => { const f = () => setC(mem); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return c;
}
