import { useEffect, useState } from 'react';

/**
 * How this angler fishes — so every advice fits *him*: patent or free angling per lake, the methods he uses,
 * the fish he wants. Stored on this phone only (nothing of it is public).
 */
export type Permit = 'patent' | 'free';
export type Method = 'natural' | 'deadbait' | 'soft' | 'finesse' | 'hard';
export const METHODS: Method[] = ['natural', 'soft', 'finesse', 'hard', 'deadbait'];
export interface Angler { permits: Record<string, Permit>; methods: Method[]; targets: string[] }

const KEY = 'aufish:angler';
const EVT = 'aufish-angler';
const empty = (): Angler => ({ permits: {}, methods: [...METHODS], targets: [] });
const read = (): Angler => {
  try {
    const a = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Partial<Angler> | null;
    if (!a) return empty();
    return { permits: a.permits ?? {}, methods: (a.methods ?? METHODS).filter((m): m is Method => METHODS.includes(m as Method)), targets: Array.isArray(a.targets) ? a.targets.slice(0, 30) : [] };
  } catch { return empty(); }
};
let mem = read();
const save = (a: Angler) => { mem = a; try { localStorage.setItem(KEY, JSON.stringify(a)); } catch { /* memory only */ } window.dispatchEvent(new Event(EVT)); };

export const getAngler = () => mem;
export const permitFor = (lakeId: string | null | undefined): Permit | null => (lakeId ? mem.permits[lakeId] ?? null : null);
export const setPermit = (lakeId: string, p: Permit | null) => { const permits = { ...mem.permits }; if (p) permits[lakeId] = p; else delete permits[lakeId]; save({ ...mem, permits }); };
export const setMethods = (m: Method[]) => save({ ...mem, methods: m.length ? m : [...METHODS] });
export const toggleTarget = (species: string) => save({ ...mem, targets: mem.targets.includes(species) ? mem.targets.filter((x) => x !== species) : [...mem.targets, species] });
export function useAngler() {
  const [a, setA] = useState(mem);
  useEffect(() => { const f = () => setA(mem); window.addEventListener(EVT, f); return () => window.removeEventListener(EVT, f); }, []);
  return a;
}
