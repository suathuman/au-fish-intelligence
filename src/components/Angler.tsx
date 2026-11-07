import { useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n, type T } from '../i18n';
import type { TKey } from '../i18n/tr';
import type { Lake } from '../fishing/lakes';
import { inClosedSeason, type LegalRule } from '../fishing/rules';
import { FREE_RULES } from '../fishing/freeRules';
import { METHODS, permitFor, setMethods, setPermit, toggleTarget, useAngler, type Method, type Permit } from '../lib/angler';
import { addRod, listRods, removeRod, type Rod } from '../services/rods';
import { IcClose } from './icons';

const dm = (s: string) => s.split('-').reverse().join('.');

/** Legal status of one species at this lake at time t0 — only from the official rule rows. */
export function legalStatus(t: T, lake: Lake | null, r: LegalRule | undefined, t0: number): { cls: string; txt: string } {
  if (!r) return { cls: 'c-yok', txt: lake ? t('leg.unknown') : t('leg.lakeNone') };
  if (r.protectedAllYear) return { cls: 'c-kotu', txt: t('leg.protected') };
  if (inClosedSeason(r, t0) && r.closed) return { cls: 'c-kotu', txt: t('leg.closed', { from: dm(r.closed.from), to: dm(r.closed.to) }) };
  const parts = [t('leg.open')];
  if (r.minSizeCm) parts.push(t('leg.min', { cm: r.minSizeCm }));
  parts.push(r.dailyLimit ? t('leg.limit', { n: r.dailyLimit }) : lake?.limitsStated === false ? t('leg.limitNA') : t('leg.noLimit'));
  return { cls: 'c-iyi', txt: parts.join(', ') };
}
/** Display name: translated where the app knows the fish, else the label of the official text. */
export const spName = (t: T, r: { species: string; label?: string }) => { const k = `sp.${r.species}` as TKey; const s = t(k); return s === k ? r.label ?? r.species : s; };
/** Effective permit at this lake: no free angling here → always patent. */
export const effectivePermit = (lake: Lake | null): Permit | null => (lake && lake.free.allowed !== true ? 'patent' : permitFor(lake?.id));

/** "I fish here: with patent | without patent" — one tap, remembered per lake. */
export function PermitSwitch({ lake }: { lake: Lake | null }) {
  const { t } = useI18n();
  useAngler();
  if (!lake) return null;
  if (lake.free.allowed !== true) return <p className="small am-only">{lake.free.allowed === false ? t('am.onlyPatent', { lake: lake.name }) : t('am.freeUnclear', { lake: lake.name })}</p>;
  const p = permitFor(lake.id);
  return (
    <div className="am-permit" role="radiogroup" aria-label={t('am.permitQ', { lake: lake.name })}>
      <span className="small">{t('am.permitQ', { lake: lake.name })}</span>
      <div className="seg">
        <button role="radio" aria-checked={p === 'patent'} className={p === 'patent' ? 'on' : ''} onClick={() => setPermit(lake.id, 'patent')}>{t('am.patent')}</button>
        <button role="radio" aria-checked={p === 'free'} className={p === 'free' ? 'on' : ''} onClick={() => setPermit(lake.id, 'free')}>{t('am.free')}</button>
      </div>
    </div>
  );
}

/** What the free-angling rules at this lake allow, in plain words (from FREE_RULES). */
export function FreeSummary({ lake }: { lake: Lake }) {
  const { t } = useI18n();
  const r = FREE_RULES[lake.id];
  if (lake.free.allowed !== true || !r) return null;
  const items: string[] = [t('am.f.rods', { n: r.rods ?? 1 })];
  if (r.barbless) items.push(t('am.f.barbless'));
  if (r.float) items.push(t('am.f.float'));
  items.push(r.lures === false ? t('am.f.noLures') : t('am.f.luresUnverified'));
  if (r.deadbait === false) items.push(t('am.f.noBaitfish'));
  if (r.flies) items.push(t('am.f.flies'));
  if (r.card) items.push(t('am.f.card'));
  return <ul className="am-free small">{items.map((x) => <li key={x}>{x}</li>)}</ul>;
}

/** The angler's target fish at this lake: open or closed today, minimum size, daily limit. */
export function TargetRules({ t0, compact }: { t0: number; compact?: boolean }) {
  const app = useApp();
  const { t } = useI18n();
  const a = useAngler();
  const lake = app.lakeInfo;
  if (!lake) return null;
  const rules = lake.rules.filter((r, i, all) => all.findIndex((x) => x.species === r.species) === i);
  const mine = rules.filter((r) => a.targets.includes(r.species));
  if (compact && !mine.length) return null;
  const scored = ['Egli', 'Hecht', 'Zander'];
  return (
    <section className="pn-sec am-targets">
      <div className="pn-h"><h2>{t('am.targetsT', { lake: lake.name })}</h2></div>
      <ul className="am-tl">
        {(compact ? mine : rules).map((r) => { const s = legalStatus(t, lake, r, t0); const on = a.targets.includes(r.species); return (
          <li key={r.species} className={on ? 'on' : ''}>
            {!compact && <input type="checkbox" checked={on} onChange={() => toggleTarget(r.species)} aria-label={spName(t, r)} />}
            <b>{spName(t, r)}</b>
            <span className={`chip ${s.cls}`}>{s.txt}</span>
            {on && !scored.includes(r.species) && <p className="small muted">{t('am.noScore')}</p>}
          </li>
        ); })}
      </ul>
      <p className="pn-legend">{t('leg.noteLake', { lake: lake.name, stand: lake.stand })}</p>
    </section>
  );
}

/** "Mein Fischen": patent per lake, methods, target fish, own rods with casting weight. */
export function AnglerSheet({ onClose }: { onClose: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  const a = useAngler();
  const [rods, setRods] = useState<Rod[]>(listRods());
  const [rn, setRn] = useState(''); const [lo, setLo] = useState(''); const [hi, setHi] = useState('');
  const lake = app.lakeInfo;
  const tog = (m: Method) => setMethods(a.methods.includes(m) ? a.methods.filter((x) => x !== m) : [...a.methods, m]);
  return (
    <div className="sheet-bg" onClick={onClose}>
      <div className="sheet" onClick={(e) => e.stopPropagation()} role="dialog" aria-label={t('am.title')}>
        <div className="grab" />
        <div className="row"><h2>{t('am.title')}</h2><button className="icon-btn" onClick={onClose} aria-label={t('h.close')}><IcClose /></button></div>
        <p className="small">{t('am.intro')}</p>

        <h3 className="am-h">{t('am.permitT')}</h3>
        <PermitSwitch lake={lake} />
        {lake && permitFor(lake.id) === 'free' && <FreeSummary lake={lake} />}
        {lake && lake.buyUrl && permitFor(lake.id) !== 'patent' && <a className="small" href={lake.buyUrl} target="_blank" rel="noreferrer">{t('am.buy', { lake: lake.name })}</a>}

        <h3 className="am-h">{t('am.methodsT')}</h3>
        <div className="am-methods">
          {METHODS.map((m) => <button key={m} className={a.methods.includes(m) ? 'on' : ''} aria-pressed={a.methods.includes(m)} onClick={() => tog(m)}><b>{t(`am.m.${m}` as TKey)}</b><span className="small muted">{t(`am.md.${m}` as TKey)}</span></button>)}
        </div>

        <TargetRules t0={Date.now()} />

        <h3 className="am-h">{t('am.rodsT')}</h3>
        <p className="small muted">{t('am.rodsB')}</p>
        {rods.map((r) => <div key={r.id} className="row line"><span>{r.name}{r.castMinG && r.castMaxG ? ` · ${r.castMinG}–${r.castMaxG} g` : ''}</span><button className="btn-ghost small" onClick={() => { removeRod(r.id); setRods(listRods()); }} aria-label={t('j.delete')}><IcClose size={14} /></button></div>)}
        <div className="am-rod">
          <input placeholder={t('jr.rodName')} value={rn} onChange={(e) => setRn(e.target.value)} maxLength={60} />
          <input placeholder={t('am.from')} inputMode="numeric" value={lo} onChange={(e) => setLo(e.target.value.replace(/\D/g, ''))} aria-label={t('am.from')} />
          <input placeholder={t('am.to')} inputMode="numeric" value={hi} onChange={(e) => setHi(e.target.value.replace(/\D/g, ''))} aria-label={t('am.to')} />
          <button className="btn-ghost" onClick={() => { if (addRod(rn, +lo || undefined, +hi || undefined)) { setRn(''); setLo(''); setHi(''); setRods(listRods()); } }}>{t('jr.rodAdd')}</button>
        </div>
        <p className="pn-legend">{t('am.private')}</p>
      </div>
    </div>
  );
}

/** Entry row (settings, gear tab): what Bisszyt knows about how you fish, one tap to change it. */
export function AnglerRow() {
  const app = useApp();
  const { t } = useI18n();
  const a = useAngler();
  const [open, setOpen] = useState(false);
  const lake = app.lakeInfo;
  const p = effectivePermit(lake);
  const bits = [lake ? `${lake.name}: ${p === 'patent' ? t('am.withPatent') : p === 'free' ? t('am.withoutPatent') : t('am.unknown')}` : null,
    a.methods.length < METHODS.length ? a.methods.map((m) => t(`am.m.${m}` as TKey)).join(', ') : null,
    a.targets.length ? a.targets.join(', ') : null].filter(Boolean);
  return (
    <>
      <button className="set-blk am-row" onClick={() => setOpen(true)}>
        <b>{t('am.title')}</b>
        <span className="small muted">{bits.length ? bits.join(' · ') : t('am.intro')}</span>
      </button>
      {open && <AnglerSheet onClose={() => setOpen(false)} />}
    </>
  );
}
