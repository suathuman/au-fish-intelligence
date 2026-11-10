import type { RigId } from '../fishing/species';
import { artSrc, useArt } from './fishPhoto';

/** Line drawings of each rig (schematic, not to scale). Water surface at top, bottom at the dashed line. */
const L = { stroke: 'currentColor', strokeWidth: 1.6, fill: 'none', strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
const Lead = ({ x, y, r = 5 }: { x: number; y: number; r?: number }) => <ellipse cx={x} cy={y} rx={r} ry={r * 0.8} fill="#9fb3c2" />;
const Hook = ({ x, y }: { x: number; y: number }) => <path d={`M${x} ${y - 6} v8 a4 4 0 0 1 -8 0`} {...L} />;
const Shad = ({ x, y, s = 1, c = '#6fc3e8' }: { x: number; y: number; s?: number; c?: string }) => (
  <path d={`M${x} ${y} q${12 * s} ${-7 * s} ${26 * s} 0 l${6 * s} ${-5 * s} v${10 * s} l${-6 * s} ${-5 * s} q${-14 * s} ${7 * s} ${-26 * s} 0 z`} fill={c} opacity=".9" />
);
const Bottom = () => <path d="M6 82 H154" stroke="currentColor" strokeWidth="1" strokeDasharray="3 4" opacity=".45" />;
const Surface = () => <path d="M6 14 q10 -3 20 0 t20 0 t20 0 t20 0 t20 0 t20 0 t20 0" stroke="#6fc3e8" strokeWidth="1.2" fill="none" opacity=".6" />;

const DRAW: Record<RigId, JSX.Element> = {
  jig: <><Surface /><Bottom /><path d="M20 14 L92 70" {...L} /><circle cx="95" cy="72" r="5" fill="#9fb3c2" /><Shad x={99} y={72} /><path d="M100 79 q20 -18 40 0" stroke="#6fc3e8" strokeDasharray="2 3" fill="none" opacity=".5" /></>,
  dropshot: <><Surface /><Bottom /><path d="M30 14 V76" {...L} /><Lead x={30} y={78} /><path d="M30 50 h4" {...L} /><Shad x={34} y={50} s={0.8} /><text x="44" y="68" fontSize="8" fill="currentColor" opacity=".6">20–60 cm</text></>,
  carolina: <><Surface /><Bottom /><path d="M14 14 L54 76" {...L} /><Lead x={56} y={77} /><circle cx="64" cy="77" r="2" fill="#e9c46a" /><rect x="68" y="75" width="6" height="4" rx="1" fill="#9fb3c2" /><path d="M74 77 H120" {...L} /><Shad x={120} y={74} s={0.8} /></>,
  texas: <><Surface /><Bottom /><path d="M14 14 L80 74" {...L} /><path d="M80 74 l7 -3 v6 z" fill="#9fb3c2" /><Shad x={88} y={74} s={0.9} c="#7dd3a6" /></>,
  spinner: <><Surface /><path d="M14 30 H96" {...L} /><ellipse cx="108" cy="30" rx="9" ry="4" fill="#e9c46a" transform="rotate(-25 108 30)" /><path d="M100 30 H128" {...L} /><path d="M128 26 v8 a3 3 0 0 0 6 0" {...L} /></>,
  wobbler: <><Surface /><path d="M14 30 H86" {...L} /><path d="M88 30 q16 -10 40 -2 q-4 9 -24 10 q-12 1 -16 -8z" fill="#7dd3a6" /><path d="M88 31 l-7 5" stroke="#9fb3c2" strokeWidth="3" /><circle cx="122" cy="29" r="1.6" fill="#04101c" /></>,
  pose: <><Surface /><Bottom /><path d="M14 8 L60 10" {...L} /><path d="M60 4 v20" stroke="#f07167" strokeWidth="4" strokeLinecap="round" /><path d="M60 24 V64" {...L} /><circle cx="60" cy="52" r="2" fill="#9fb3c2" /><Hook x={64} y={66} /></>,
  grund: <><Surface /><Bottom /><path d="M14 10 L80 74" {...L} /><rect x="80" y="70" width="12" height="10" rx="3" fill="#9fb3c2" /><path d="M92 76 H132" {...L} /><Hook x={136} y={78} /></>,
  hegene: <><Surface /><path d="M60 8 V78" {...L} />{[24, 36, 48, 60, 72].map((y) => <g key={y}><path d={`M60 ${y} h8`} {...L} /><circle cx="70" cy={y} r="2.2" fill="#e9c46a" /></g>)}<Lead x={60} y={80} r={4} /></>,
  koederfisch: <><Surface /><Bottom /><path d="M14 8 L58 10" {...L} /><path d="M58 4 v18" stroke="#f07167" strokeWidth="4" strokeLinecap="round" /><path d="M58 22 V52" {...L} /><path d="M58 52 V58" stroke="#9fb3c2" strokeWidth="2.2" /><Shad x={58} y={62} s={1.1} c="#b8c7d3" /></>,
};

/** Rig picture: our underwater illustration (Artlist AI) when present, else the line drawing. */
export function RigDrawing({ id, big }: { id: RigId; big?: boolean }) {
  const art = useArt();
  const a = artSrc(art, 'rig', id);
  if (a) return <img className={`rig-img ${big ? 'big' : ''}`} src={a} alt="" loading="lazy" decoding="async" />;
  return <svg viewBox="0 0 160 90" className="rig-svg" role="img" aria-hidden="true">{DRAW[id]}</svg>;
}
