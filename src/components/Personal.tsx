import { useMemo, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import type { TKey } from '../i18n/tr';
import { Card } from './ui';
import { spNameKey } from './day';
import { challenges } from '../lib/challenges';
import { patterns, matches, HOURS, WINDS, DIRS, type Pattern } from '../lib/patterns';
import { renderCard, shareImage } from '../lib/shareCard';
import { firstName, useProfile } from '../lib/profile';
import { getMe, wallet } from '../services/community';
import { fmtTime, zurichDateKey, zurichParts } from '../lib/time';
import { NO_CATCH, type Catch } from '../services/journal';
import { IcShare } from './icons';
import type { SpeciesId } from '../fishing/rules';
import { SPECIES_TR } from '../fishing/engine';

const MONTHS = ['mo.1', 'mo.2', 'mo.3', 'mo.4', 'mo.5', 'mo.6', 'mo.7', 'mo.8', 'mo.9', 'mo.10', 'mo.11', 'mo.12'] as const;
export const monthName = (t: (k: TKey) => string, month: string) => t(MONTHS[Number(month.slice(5, 7)) - 1]!);

/** Three relaxed tasks for this month (own Fangbuch). */
export function MonthTasks({ compact }: { compact?: boolean }) {
  const { t } = useI18n();
  const app = useApp();
  const name = firstName(useProfile());
  const ch = useMemo(() => challenges(app.catches), [app.catches]);
  const done = ch.items.filter((c) => c.done).length;
  if (compact) return <p className="pn-tasks">{t('ch.compact', { done, all: ch.items.length, month: monthName(t, ch.month) })}</p>;
  return (
    <Card title={t('ch.title', { month: monthName(t, ch.month) })}>
      <p className="small">{done === ch.items.length ? (name ? t('ch.allDoneN', { name }) : t('ch.allDone')) : t('ch.intro')}</p>
      <ul className="ch-list">
        {ch.items.map((c) => (
          <li key={c.id} className={c.done ? 'on' : ''}>
            <span className="ch-ic" aria-hidden="true">{c.done ? '✓' : ''}</span>
            <span className="ch-t"><b>{t(`ch.${c.id}` as TKey)}</b><small className="muted">{c.done ? t('ch.done') : `${c.have}/${c.need}`}</small></span>
            <i className="ch-bar"><i style={{ width: `${(c.have / c.need) * 100}%` }} /></i>
          </li>
        ))}
      </ul>
      <p className="note">{t('ch.note')}</p>
    </Card>
  );
}

function patternLines(t: (k: TKey, v?: Record<string, string | number>) => string, p: Pattern): string[] {
  const pct = (x: { n: number; of: number }) => Math.round((x.n / x.of) * 100);
  const out: string[] = [];
  if (p.hour) out.push(t('pat.hour', { slot: t(HOURS[p.hour.v]), p: pct(p.hour) }));
  if (p.wind) out.push(t('pat.wind', { w: t(WINDS[p.wind.v]), p: pct(p.wind) }));
  if (p.dir) out.push(t('pat.dir', { dir: t(DIRS[p.dir.v] as TKey), p: pct(p.dir) }));
  if (p.water) out.push(t('pat.water', { lo: p.water.v[0], hi: p.water.v[1], p: pct(p.water) }));
  if (p.bait) out.push(t('pat.bait', { bait: p.bait.v, p: pct(p.bait) }));
  if (p.color) out.push(t('pat.color', { c: t(`col.${p.color.v}` as TKey), p: pct(p.color) }));
  if (p.depth) out.push(t('pat.depth', { lo: p.depth.v[0], hi: p.depth.v[1], p: pct(p.depth) }));
  return out;
}

/** What the own catches have in common, per species. */
export function MyPatterns({ list }: { list: Catch[] }) {
  const { t } = useI18n();
  const ps = useMemo(() => patterns(list), [list]);
  const fish = list.filter((c) => c.species !== NO_CATCH).length;
  return (
    <Card title={t('pat.title')}>
      {!ps.length && <p className="small muted">{t('pat.empty', { n: Math.max(0, 5 - fish) })}</p>}
      {ps.map((p) => {
        const lines = patternLines(t, p);
        return (
          <div key={p.species} className="pat-sp">
            <b>{t(spNameKey(p.species))} <span className="muted small">· {t('pat.n', { n: p.n })}</span></b>
            {lines.length ? <ul>{lines.map((l) => <li key={l}>{l}</li>)}</ul> : <p className="small muted">{t('pat.none')}</p>}
          </div>
        );
      })}
      <p className="note">{t('pat.note')}</p>
    </Card>
  );
}

/** Dashboard line: does today look like the angler's own catch days? Only when the Fangbuch has a clear pattern. */
export function TodayForYou() {
  const { t } = useI18n();
  const app = useApp();
  const name = firstName(useProfile());
  const res = useMemo(() => {
    const today = zurichDateKey(Date.now());
    for (const p of patterns(app.catches)) {
      const sp = (Object.entries(SPECIES_TR).find(([, v]) => v === p.species)?.[0] ?? '') as SpeciesId;
      const list = app.scores[sp];
      if (!list?.length) continue;
      const f = app.forecast.data;
      let best: { t: number; score: number; m: ('hour' | 'wind' | 'dir')[] } | null = null;
      for (const s of list) {
        if (s.blocked || s.t < Date.now() - 1800e3 || zurichParts(s.t).date !== today) continue;
        const h = f?.hours.find((x) => x.t === s.t);
        if (!h) continue;
        const m = matches(p, h);
        if (m.length >= 2 && (!best || m.length > best.m.length || (m.length === best.m.length && s.score > best.score))) best = { t: s.t, score: s.score, m };
      }
      if (best) return { p, ...best };
    }
    return null;
  }, [app.catches, app.scores, app.forecast.data]);
  if (!res) return null;
  const what = res.m.map((k) => (k === 'hour' ? t(HOURS[res.p.hour!.v]) : k === 'wind' ? t(WINDS[res.p.wind!.v]) : t(DIRS[res.p.dir!.v] as TKey))).join(', ');
  const vars = { name, species: t(spNameKey(res.p.species)), time: fmtTime(res.t), what };
  return <p className="pn-mine">{name ? t('mine.todayN', vars) : t('mine.today', vars)}</p>;
}

let linkCache: string | null = null;
async function inviteLink() {
  if (linkCache) return linkCache;
  if (getMe()) { try { linkCache = (await wallet()).link; return linkCache; } catch { /* not signed in on server */ } }
  return 'https://au-fish-intelligence.pages.dev';
}

/** "Als Bild teilen": story picture of one catch. */
export function ShareCatchImage({ c }: { c: Catch }) {
  const { t } = useI18n();
  const app = useApp();
  const prof = useProfile();
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const go = async () => {
    setBusy(true); setMsg('');
    try {
      const link = await inviteLink();
      const blob = await renderCard({
        photo: c.photo, species: t(spNameKey(c.species)), lengthCm: c.lengthCm, date: new Date(c.t).toLocaleDateString(),
        lake: app.region?.lake?.name ?? null, water: c.waterTemp, air: c.airTemp, wind: c.wind, pressure: c.pressure, bait: [c.bait, c.color ? t(`col.${c.color}` as TKey) : null, c.depthM != null ? t('jr.depthV', { m: c.depthM }) : null].filter(Boolean).join(' · ') || null,
        angler: firstName(prof) || null, link,
        labels: { water: t('q.water'), air: t('q.air'), wind: t('q.wind'), pressure: t('q.pressure'), bait: t('sc.bait'), by: t('sc.by'), join: t('sc.join') },
      });
      const r = await shareImage(blob, t('sc.text', { species: t(spNameKey(c.species)), link }));
      if (r === 'saved') setMsg(t('sc.saved'));
    } catch (e) {
      if (!(e instanceof DOMException && e.name === 'AbortError')) setMsg(t('sc.fail'));
    }
    setBusy(false);
  };
  return (<>
    <button className="btn-ghost" disabled={busy} onClick={() => void go()}><IcShare size={16} /> {busy ? t('sc.busy') : t('sc.cta')}</button>
    {msg && <p className="small muted">{msg}</p>}
  </>);
}
