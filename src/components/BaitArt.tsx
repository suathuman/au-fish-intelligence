import type { BaitId } from '../lib/baits';
import { artSrc, useArt } from './fishPhoto';

/** Our own bait illustrations (no third-party artwork): simple, colourful, readable at 64 px on a light tile. */
export default function BaitArt({ k, size = 72 }: { k: BaitId; size?: number }) {
  const art = useArt();
  const a = artSrc(art, 'bait', k);
  if (a) return <img className="bait-img" src={a} alt="" width={size} height={Math.round(size * 0.62)} loading="lazy" decoding="async" />;
  return <BaitSvg k={k} size={size} />;
}

/** Fallback drawings while the pictures load or if one is missing. */
function BaitSvg({ k, size }: { k: BaitId; size: number }) {
  const ink = '#1c2633';
  const common = { width: size, height: size * 0.62, viewBox: '0 0 100 62', 'aria-hidden': true } as const;
  switch (k) {
    case 'shad': return (
      <svg {...common}><defs><linearGradient id="bs" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5b6b3a" /><stop offset=".55" stopColor="#c9b56a" /><stop offset="1" stopColor="#f2eadb" /></linearGradient></defs>
        <path d="M8 31c8-12 34-15 56-11l12 2 6-10c3 0 4 2 4 4l-4 15 4 15c0 2-1 4-4 4l-6-10-12 2C42 46 16 43 8 31z" fill="url(#bs)" stroke={ink} strokeWidth="1.5" />
        <path d="M26 24v14M34 22v17M42 21v19" stroke="#3b4424" strokeWidth="3" opacity=".55" /><circle cx="16" cy="29" r="2.6" fill={ink} /><path d="M10 34c3 1 6 1 9 0" stroke="#b5453a" strokeWidth="2" /></svg>);
    case 'twister': return (
      <svg {...common}><path d="M10 30c0-6 6-9 16-9h22c6 0 9 2 9 6v6c0 4-3 6-9 6H26c-10 0-16-3-16-9z" fill="#c9e33b" stroke={ink} strokeWidth="1.5" />
        <path d="M56 26c10-8 22-6 26 2s-4 18-14 16c-8-1-8-9-2-10" fill="none" stroke="#c9e33b" strokeWidth="7" strokeLinecap="round" /><path d="M56 26c10-8 22-6 26 2s-4 18-14 16c-8-1-8-9-2-10" fill="none" stroke={ink} strokeWidth="1" opacity=".5" />
        <path d="M22 22v17M30 22v17M38 22v17" stroke={ink} opacity=".25" /></svg>);
    case 'creature': return (
      <svg {...common}><path d="M14 31c0-7 8-10 20-10h18c5 0 8 4 8 10s-3 10-8 10H34c-12 0-20-3-20-10z" fill="#7a4e2d" stroke={ink} strokeWidth="1.5" />
        <path d="M58 25l20-12M58 37l20 12M60 29l26-4M60 33l26 4" stroke="#7a4e2d" strokeWidth="4" strokeLinecap="round" /><circle cx="20" cy="29" r="2" fill="#f1d35b" /></svg>);
    case 'wobbler': return (
      <svg {...common}><path d="M6 33l10-6 4 12z" fill="#e9eef2" stroke={ink} strokeWidth="1.5" /><path d="M16 30c6-12 40-14 58-6 6 3 8 7 2 11-18 10-50 10-60 0z" fill="#e8b83a" stroke={ink} strokeWidth="1.5" />
        <path d="M30 22c12-4 30-4 42 2" stroke="#3d7a3a" strokeWidth="5" opacity=".7" /><circle cx="26" cy="30" r="4" fill="#fff" stroke={ink} /><circle cx="26" cy="30" r="1.8" fill={ink} />
        <path d="M40 44l-3 6m3-6 3 6M64 42l-3 6m3-6 3 6" stroke={ink} strokeWidth="1.4" /><path d="M76 30l10 0" stroke={ink} strokeWidth="1.4" /></svg>);
    case 'jerk': return (
      <svg {...common}><path d="M8 31c6-8 50-12 70-6l10-6-2 12 2 12-10-6C58 43 14 39 8 31z" fill="#d9dfe6" stroke={ink} strokeWidth="1.5" />
        <path d="M14 27c18-4 40-5 62-2" stroke="#2e6db0" strokeWidth="6" opacity=".75" /><circle cx="18" cy="30" r="3" fill={ink} /><path d="M36 39l-3 6m3-6 3 6M60 38l-3 6m3-6 3 6" stroke={ink} strokeWidth="1.4" /></svg>);
    case 'spinner': return (
      <svg {...common}><path d="M8 31h84" stroke={ink} strokeWidth="1.5" /><ellipse cx="34" cy="31" rx="15" ry="9" fill="#f0c43c" stroke={ink} strokeWidth="1.5" transform="rotate(-18 34 31)" />
        <circle cx="34" cy="30" r="3" fill="#d2452f" /><rect x="54" y="27" width="18" height="8" rx="4" fill="#d2452f" stroke={ink} /><path d="M80 31l6-5m-6 5 6 5" stroke={ink} strokeWidth="1.5" /><path d="M72 31h6" stroke={ink} strokeWidth="3" /></svg>);
    case 'spoon': return (
      <svg {...common}><path d="M14 31c4-12 38-16 58-8 8 3 8 13 0 16-20 8-54 4-58-8z" fill="#c8ced6" stroke={ink} strokeWidth="1.5" />
        <path d="M24 27c14-6 34-6 46-2" stroke="#d2452f" strokeWidth="5" opacity=".8" /><path d="M24 35c14 4 30 4 44 0" stroke="#fff" strokeWidth="3" opacity=".7" /><path d="M78 31h8m0 0 4-4m-4 4 4 4" stroke={ink} strokeWidth="1.5" /></svg>);
    case 'worm': return (
      <svg {...common}><path d="M10 40c10-18 22 6 32-10s20-14 26-2 14 10 22-6" fill="none" stroke="#c2485a" strokeWidth="8" strokeLinecap="round" />
        <path d="M10 40c10-18 22 6 32-10s20-14 26-2 14 10 22-6" fill="none" stroke="#8b2f3f" strokeWidth="1.2" opacity=".6" /><path d="M54 25l4 4" stroke="#f0a0aa" strokeWidth="5" strokeLinecap="round" /></svg>);
    case 'maggot': return (
      <svg {...common}>{[[24, 26, -20], [44, 34, 10], [62, 24, -10], [36, 44, 25], [70, 40, 5]].map(([x, y, r], i) => (
        <g key={i} transform={`rotate(${r} ${x} ${y})`}><ellipse cx={x} cy={y} rx="11" ry="5" fill="#f1e6c8" stroke="#a89770" strokeWidth="1.2" />
          <path d={`M${x! - 5} ${y! - 4.5}v9M${x} ${y! - 5}v10M${x! + 5} ${y! - 4.5}v9`} stroke="#c9b993" strokeWidth=".8" /></g>))}</svg>);
    case 'deadbait': return (
      <svg {...common}><path d="M10 31c10-12 40-14 58-6l12-8c2 0 3 2 3 4l-3 10 3 10c0 2-1 4-3 4l-12-8C50 45 20 43 10 31z" fill="#c7d1d8" stroke={ink} strokeWidth="1.5" />
        <path d="M18 27c16-6 34-6 48-2" stroke="#7d8f9c" strokeWidth="5" opacity=".7" /><circle cx="19" cy="29" r="3" fill="#fff" stroke={ink} /><circle cx="19" cy="29" r="1.3" fill={ink} /><path d="M40 40c8 2 16 2 22 0" stroke="#d07a4d" strokeWidth="3" opacity=".7" /></svg>);
    case 'corn': return (
      <svg {...common}>{[[30, 30], [44, 24], [44, 38], [58, 30], [72, 26], [70, 40]].map(([x, y], i) => (
        <path key={i} d={`M${x! - 6} ${y! - 2}c0-6 12-6 12 0l-2 8c-1 3-7 3-8 0z`} fill="#f3c52b" stroke="#b58a12" strokeWidth="1.2" />))}</svg>);
    case 'boilie': return (
      <svg {...common}><circle cx="38" cy="32" r="14" fill="#d98a3b" stroke={ink} strokeWidth="1.5" /><circle cx="64" cy="32" r="11" fill="#c94d6a" stroke={ink} strokeWidth="1.5" />
        <circle cx="33" cy="27" r="3" fill="#fff" opacity=".35" /><circle cx="60" cy="28" r="2.5" fill="#fff" opacity=".35" /><path d="M75 32h12" stroke={ink} strokeWidth="1.2" strokeDasharray="2 2" /></svg>);
    case 'bread': return (
      <svg {...common}><path d="M20 40c-6-14 8-24 30-24s36 10 30 24z" fill="#d9a35a" stroke={ink} strokeWidth="1.5" /><path d="M26 40c-2-8 8-15 24-15s26 7 24 15z" fill="#f6e3bf" />
        <path d="M36 30l-2 6M50 28v7M62 30l2 6" stroke="#c48a3e" strokeWidth="1.4" /></svg>);
    case 'nymph': return (
      <svg {...common}><path d="M8 31h84" stroke={ink} strokeWidth="1" />{[24, 46, 68].map((x) => (
        <g key={x}><path d={`M${x} 31v8`} stroke={ink} strokeWidth="1" /><ellipse cx={x + 4} cy="42" rx="6" ry="3.2" fill="#5a4630" stroke={ink} strokeWidth="1" /><circle cx={x - 1} cy="42" r="2.3" fill="#d9b44a" /></g>))}
        <path d="M86 31v12" stroke={ink} /><rect x="83" y="43" width="6" height="10" rx="2" fill="#7d8792" stroke={ink} /></svg>);
  }
}
