/** Minimal 1.6px line icons (24×24), currentColor. */
const P = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const };
type I = { size?: number; className?: string };
const S = ({ size = 20, className, children }: I & { children: React.ReactNode }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" className={className} aria-hidden="true" {...P}>{children}</svg>
);
export const IcOverview = (p: I) => <S {...p}><rect x="3.5" y="3.5" width="7" height="7" rx="2" /><rect x="13.5" y="3.5" width="7" height="7" rx="2" /><rect x="3.5" y="13.5" width="7" height="7" rx="2" /><rect x="13.5" y="13.5" width="7" height="7" rx="2" /></S>;
export const IcWind = (p: I) => <S {...p}><path d="M3 8h11a3 3 0 1 0-3-3" /><path d="M3 12h16a3 3 0 1 1-3 3" /><path d="M3 16h7" /></S>;
export const IcFish = (p: I) => <S {...p}><path d="M3 12c3-4.5 8-6 12-3.5L20 6v12l-5-2.5C11 18 6 16.5 3 12Z" /><circle cx="14" cy="11" r=".6" fill="currentColor" /></S>;
export const IcMap = (p: I) => <S {...p}><path d="M9 4 3.5 6v14L9 18l6 2 5.5-2V4L15 6 9 4Z" /><path d="M9 4v14M15 6v14" /></S>;
export const IcBook = (p: I) => <S {...p}><path d="M5 4.5h10a4 4 0 0 1 4 4v11H9a4 4 0 0 1-4-4v-11Z" /><path d="M9 9h6M9 13h4" /></S>;
export const IcPeople = (p: I) => <S {...p}><circle cx="9" cy="8.5" r="3.2" /><path d="M3.5 19a5.5 5.5 0 0 1 11 0" /><circle cx="16.5" cy="9.5" r="2.6" /><path d="M15.5 14.2a4.6 4.6 0 0 1 5 4.8" /></S>;
export const IcRefresh = (p: I) => <S {...p}><path d="M20 11a8 8 0 1 0-2.3 5.7" /><path d="M20 4v7h-7" /></S>;
export const IcSunrise = (p: I) => <S {...p}><path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 4v4M5.6 7.6l1.4 1.4M18.4 7.6 17 9" /></S>;
export const IcSunset = (p: I) => <S {...p}><path d="M4 18h16M7 14a5 5 0 0 1 10 0M12 8V4M10 6l2 2 2-2" /></S>;
export const IcMoon = (p: I) => <S {...p}><path d="M19 14.5A7.5 7.5 0 0 1 9.5 5a7.5 7.5 0 1 0 9.5 9.5Z" /></S>;
export const IcDrop = (p: I) => <S {...p}><path d="M12 3.5s6 6.4 6 10.5a6 6 0 0 1-12 0c0-4.1 6-10.5 6-10.5Z" /></S>;
export const IcTarget = (p: I) => <S {...p}><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r=".8" fill="currentColor" /></S>;
export const IcStar = (p: I) => <S {...p}><path d="m12 4 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.4 7.2 18.9l.9-5.4-3.9-3.8 5.4-.8L12 4Z" /></S>;
export const IcPin = (p: I) => <S {...p}><path d="M12 21s6.5-6 6.5-11a6.5 6.5 0 1 0-13 0c0 5 6.5 11 6.5 11Z" /><circle cx="12" cy="10" r="2.3" /></S>;
export const IcUser = (p: I) => <S {...p}><circle cx="12" cy="8" r="3.6" /><path d="M4.5 20a7.5 7.5 0 0 1 15 0" /></S>;
export const IcChat = (p: I) => <S {...p}><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3h11A2.5 2.5 0 0 1 20 5.5v8a2.5 2.5 0 0 1-2.5 2.5H10l-4.5 4v-4h0A1.5 1.5 0 0 1 4 14.5z" /><path d="M8.5 9.5h7M8.5 12.5h4" /></S>;
export const IcPlus = (p: I) => <S {...p}><path d="M12 5v14M5 12h14" /></S>;
export const IcClose = (p: I) => <S {...p}><path d="M6 6l12 12M18 6 6 18" /></S>;
export const IcChevron = (p: I) => <S {...p}><path d="m9 6 6 6-6 6" /></S>;
export const IcAlert = (p: I) => <S {...p}><path d="M12 4 2.8 19.5h18.4L12 4Z" /><path d="M12 10v4M12 17v.2" /></S>;
export const IcCamera = (p: I) => <S {...p}><path d="M4 8h3l1.5-2h7L17 8h3v11H4V8Z" /><circle cx="12" cy="13.5" r="3.3" /></S>;
export const IcBell = (p: I) => <S {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15L6 16Z" /><path d="M10 20.5a2 2 0 0 0 4 0" /></S>;
export const IcGlobe = (p: I) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17" /></S>;
export const IcShare = (p: I) => <S {...p}><path d="M12 15V4m0 0-4 4m4-4 4 4" /><path d="M6 11H5v9h14v-9h-1" /></S>;
export const IcCheck = (p: I) => <S {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></S>;
export const IcHeart = ({ filled, ...p }: I & { filled?: boolean }) => (
  <svg width={p.size ?? 20} height={p.size ?? 20} viewBox="0 0 24 24" className={p.className} aria-hidden="true" fill={filled ? 'currentColor' : 'none'} stroke="currentColor" strokeWidth={1.6} strokeLinejoin="round">
    <path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.3 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10Z" />
  </svg>
);
export const IcLocate = (p: I) => <S {...p}><circle cx="12" cy="12" r="3.2" /><path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3" /><circle cx="12" cy="12" r="7" /></S>;
export const IcSearch = (p: I) => <S {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.4-4.4" /></S>;
export const IcLayers = (p: I) => <S {...p}><path d="m12 4 8.5 4.5L12 13 3.5 8.5 12 4Z" /><path d="m3.5 12.5 8.5 4.5 8.5-4.5" /><path d="m3.5 16.5 8.5 4.5 8.5-4.5" /></S>;

export const IcGear = (p: I) => <S {...p}><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1Z" /></S>;
export const IcNav = (p: I) => <S {...p}><path d="m3.5 11 17-7.5-7.5 17-2-7.5-7.5-2Z" /></S>;
export const IcClock = (p: I) => <S {...p}><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3 2" /></S>;
export const IcShield = (p: I) => <S {...p}><path d="M12 3.5 5 6v5.5c0 4.2 2.9 7.6 7 9 4.1-1.4 7-4.8 7-9V6l-7-2.5Z" /><path d="m9 12 2.2 2.2L15 10.4" /></S>;
