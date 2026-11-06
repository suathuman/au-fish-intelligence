import { useEffect, useState } from 'react';
import { useI18n } from '../i18n';
import { spNameKey } from '../components/day';
import { IcClose } from '../components/icons';
import { COMMUNITY, type Post } from '../data/community';
import ShareApp from '../components/ShareApp';

/** Small verified mark (blue disc with a check) shown next to the developer's name. */
function Verified({ label }: { label: string }) {
  return (
    <svg className="cm-ver" viewBox="0 0 20 20" width="18" height="18" role="img" aria-label={label}>
      <title>{label}</title>
      <circle cx="10" cy="10" r="10" fill="#1d9bf0" />
      <path d="M5.6 10.3l2.9 2.9 5.9-6.1" fill="none" stroke="#fff" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/** Community tab: the developer's own catches from Au as the first public profile, and the invitation to join. */
export default function Community({ onLog }: { onLog: () => void }) {
  const { t, locale } = useI18n();
  const [open, setOpen] = useState<Post | null>(null);
  const p = COMMUNITY;
  const when = (x: Post) => x.date.length === 7
    ? new Intl.DateTimeFormat(locale, { month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(x.date + '-15T12:00:00Z'))
    : new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' }).format(new Date(x.date + 'T12:00:00Z'));
  useEffect(() => {
    if (!open) return;
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(null); };
    document.addEventListener('keydown', esc);
    return () => document.removeEventListener('keydown', esc);
  }, [open]);

  return (
    <div className="stack">
      <section className="cm-prof">
        <div className="cm-av" aria-hidden="true">{p.initials}</div>
        <div className="cm-who">
          <h2>{p.name} <Verified label={t('cm.verified')} /></h2>
          <p className="cm-role">{t('cm.dev')}</p>
          <p className="cm-meta">{t('cm.spot')}: <b>{p.topSpot}</b> · {t('cm.posts', { n: p.posts.length })}</p>
        </div>
      </section>

      <ul className="cm-grid">
        {p.posts.map((x) => (
          <li key={x.img}>
            <button onClick={() => setOpen(x)} aria-label={`${t(spNameKey(x.species))}, ${when(x)}`}>
              <img src={`/community/${x.img}-t.webp`} alt="" loading="lazy" width={260} height={347} />
              <span className="cm-tag">{t(spNameKey(x.species))}</span>
            </button>
          </li>
        ))}
      </ul>

      <section className="cm-cta">
        <b>{t('cm.ctaT')}</b>
        <p className="small">{t('cm.ctaB')}</p>
        <div className="cm-cta-b"><button className="btn" onClick={onLog}>{t('cm.ctaBtn')}</button><ShareApp compact /></div>
      </section>

      {open && (
        <div className="sheet-bg cm-lb" onClick={() => setOpen(null)} role="dialog" aria-label={t(spNameKey(open.species))}>
          <figure onClick={(e) => e.stopPropagation()}>
            <img src={`/community/${open.img}.webp`} alt={t(spNameKey(open.species))} />
            <figcaption>
              <span><b>{t(spNameKey(open.species))}</b> · {when(open)} · {open.place}</span>
              <span className="cm-by">{p.name} <Verified label={t('cm.verified')} /></span>
            </figcaption>
            <button className="icon-btn cm-x" onClick={() => setOpen(null)} aria-label={t('h.close')}><IcClose /></button>
          </figure>
        </div>
      )}
    </div>
  );
}
