import type { GearKind } from '../data/gear';
import { artSrc, useArt } from './fishPhoto';

/** Our own flat drawings of each gear type (illustrations, not product photos). */
export default function GearArt({ kind, size = 44 }: { kind: GearKind; size?: number }) {
  const art = useArt();
  // soft baits use the shad picture; every gear picture shows the item type, not the exact product ("Symbolbild")
  const a = kind === 'softbait' || kind === 'shadset' ? artSrc(art, 'bait', 'shad') : artSrc(art, 'gear', kind);
  if (a) return <img className="gear-img" src={a} alt="" width={size * 1.6} height={size} loading="lazy" decoding="async" />;
  return <GearSvg kind={kind} size={size} />;
}

function GearSvg({ kind, size }: { kind: GearKind; size: number }) {
  const s = { width: size, height: size, viewBox: '0 0 48 48', 'aria-hidden': true } as const;
  const ink = '#1e3a5f', acc = '#0a84ff', warm = '#f59e0b', green = '#30c48d';
  switch (kind) {
    case 'rod': return <svg {...s}><path d="M6 42 42 6" stroke={ink} strokeWidth="2.4" strokeLinecap="round" /><path d="M6 42l7-7" stroke={warm} strokeWidth="5" strokeLinecap="round" /><circle cx="22" cy="26" r="2" fill="none" stroke={acc} strokeWidth="1.6" /><circle cx="31" cy="17" r="1.6" fill="none" stroke={acc} strokeWidth="1.5" /><circle cx="38" cy="10" r="1.2" fill="none" stroke={acc} strokeWidth="1.4" /></svg>;
    case 'reel': return <svg {...s}><circle cx="22" cy="24" r="12" fill={acc} opacity=".18" stroke={ink} strokeWidth="2" /><circle cx="22" cy="24" r="5" fill={ink} /><path d="M34 24h8M40 20v8" stroke={ink} strokeWidth="2.4" strokeLinecap="round" /><path d="M22 12V6h10" stroke={ink} strokeWidth="2" strokeLinecap="round" fill="none" /></svg>;
    case 'braid': return <svg {...s}><rect x="10" y="12" width="28" height="24" rx="5" fill={green} opacity=".22" stroke={ink} strokeWidth="2" /><path d="M14 18h20M14 22h20M14 26h20M14 30h20" stroke={green} strokeWidth="2" /><path d="M38 24c4 0 4 8 8 8" stroke={ink} strokeWidth="1.6" fill="none" /></svg>;
    case 'fluoro': return <svg {...s}><rect x="10" y="12" width="28" height="24" rx="5" fill="#cfe8ff" stroke={ink} strokeWidth="2" /><path d="M14 20h20M14 24h20M14 28h20" stroke="#8cc4f5" strokeWidth="2" /><path d="M38 24c4 0 4 8 8 8" stroke="#8cc4f5" strokeWidth="1.6" fill="none" /></svg>;
    case 'dsweight': return <svg {...s}><path d="M24 4v14" stroke={ink} strokeWidth="1.6" /><path d="M18 22h12l-2 16a4 4 0 0 1-8 0Z" fill="#6b7a8f" stroke={ink} strokeWidth="2" /><circle cx="24" cy="20" r="2.4" fill="none" stroke={ink} strokeWidth="1.6" /></svg>;
    case 'hook': return <svg {...s}><path d="M26 6v24a8 8 0 0 1-16 0v-4" stroke={ink} strokeWidth="2.6" fill="none" strokeLinecap="round" /><path d="M10 26l4 3" stroke={ink} strokeWidth="2.6" strokeLinecap="round" /><circle cx="26" cy="6" r="2.4" fill="none" stroke={acc} strokeWidth="1.8" /></svg>;
    case 'softbait': return <svg {...s}><path d="M6 24c6-8 18-9 26-5l8-6v22l-8-6c-8 4-20 3-26-5Z" fill={green} stroke={ink} strokeWidth="2" strokeLinejoin="round" /><circle cx="12" cy="22" r="1.6" fill={ink} /></svg>;
    case 'jighead': return <svg {...s}><circle cx="16" cy="22" r="8" fill={warm} stroke={ink} strokeWidth="2" /><circle cx="14" cy="20" r="1.8" fill={ink} /><path d="M22 24h14v8a6 6 0 0 1-12 0" stroke={ink} strokeWidth="2.4" fill="none" strokeLinecap="round" /><path d="M16 14v-6" stroke={ink} strokeWidth="1.8" /></svg>;
    case 'leader': return <svg {...s}><path d="M8 10c10 8 22 20 32 28" stroke="#7b8794" strokeWidth="2.2" fill="none" /><circle cx="8" cy="10" r="3.4" fill="none" stroke={ink} strokeWidth="2" /><path d="M38 36l4 4M42 36l-4 4" stroke={ink} strokeWidth="2" /></svg>;
    case 'shadset': return <svg {...s}><path d="M4 18c5-6 14-7 20-4l6-4v16l-6-4c-6 3-15 2-20-4Z" fill={green} stroke={ink} strokeWidth="1.8" /><path d="M14 34c5-6 14-7 20-4l6-4v16l-6-4c-6 3-15 2-20-4Z" fill={warm} stroke={ink} strokeWidth="1.8" /></svg>;
  }
}
