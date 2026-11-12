import SwissBadge from './SwissBadge';
import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import LangPicker from './LangPicker';
import { findNearestLake } from '../region/region';
import { nearestShore } from '../region/geometry';
import { IcLocate, IcMap, IcCheck, IcClock, IcFish, IcShield } from './icons';
import { checkCode, communityConfig, getMe, pendingRef } from '../services/community';
import { SignIn } from '../features/Community';
import type { SpeciesId } from '../fishing/rules';
import type { TKey } from '../i18n/tr';
import { ALL_SPECIES, SPECIES_TR } from '../fishing/engine';
import { METHODS, getAngler, setMethods, setPermit, toggleTarget, type Method, type Permit } from '../lib/angler';
import { FishPhoto, useFishCredits } from './fishPhoto';
import BaitArt from './BaitArt';
import { RigDrawing } from './Rigs';
import { useLakeSpecies, useBestByHour, groupDays, ranges, rangeTxt, spKey, useDayName } from './day';
import { useRigNow } from './RigGuide';
import { picksFor } from '../lib/baits';
import { dayScore } from '../fishing/engine';
import { inClosedSeason } from '../fishing/rules';
import { scoreLevel, ten } from '../lib/ratings';
import { zurichParts } from '../lib/time';

/** A picture for each method, so the question is answered by looking. */
const METHOD_PIC: Record<Method, JSX.Element> = {
  natural: <BaitArt k="worm" size={64} />, soft: <BaitArt k="shad" size={64} />, finesse: <RigDrawing id="dropshot" />,
  hard: <BaitArt k="wobbler" size={64} />, deadbait: <BaitArt k="deadbait" size={64} />,
};

const KEY = 'aufish:welcomed';
export const welcomed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const done = () => { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } };
const fishKey = (f: SpeciesId): TKey => `sp.${SPECIES_TR[f]}` as TKey;
type Step = 'promise' | 'spot' | 'fish' | 'method' | 'permit' | 'result';

/** A drawn lake with a pin on the bank: the spot question answered by looking (no map tiles before a place is known). */
const LakeArt = () => (
  <svg className="w-lake" viewBox="0 0 320 130" role="img" aria-hidden="true">
    <rect width="320" height="130" rx="18" fill="var(--surf)" />
    <path d="M18 78 C40 30 120 22 170 40 C220 58 268 30 302 62 C312 92 250 112 190 104 C120 96 60 118 18 78Z" fill="color-mix(in srgb,var(--acc) 30%,var(--surf))" />
    <path d="M52 76 q10 -5 20 0 t20 0 M150 66 q10 -5 20 0 t20 0 M214 84 q10 -5 20 0 t20 0" stroke="var(--acc)" strokeWidth="2" fill="none" strokeLinecap="round" opacity=".7" />
    <path d="M122 44 c0 -13 20 -13 20 0 c0 9 -10 19 -10 19 s-10 -10 -10 -19z" fill="#ff5d73" /><circle cx="132" cy="44" r="4" fill="#fff" />
  </svg>
);

/**
 * First run (docs: onboarding plan 11.11.2026) — one picture, one title, one tap per screen; nothing typed, every step skippable:
 *  1 the promise  2 where you fish (GPS → nearest bank, or the map)  3 which fish  4 which methods  5 patent (only where free angling exists)
 *  6 the result for this very place, from live data (never made up: without data it says so and offers a retry).
 * No account, no card, no price, no notification question and no name here — each of those is asked when it has a reason.
 */
export default function Welcome({ onMap, onClose, start = 0 }: { onMap: () => void; onClose: () => void; start?: number }) {
  const app = useApp();
  const { t } = useI18n();
  const lake = app.lakeInfo;
  const hasPermit = lake?.free.allowed === true;
  const steps: Step[] = ['promise', 'spot', 'fish', 'method', ...(hasPermit ? (['permit'] as const) : []), 'result'];
  const [step, setStepId] = useState<Step>(start >= 2 ? 'fish' : start === 1 ? 'spot' : 'promise');
  const idx = Math.max(0, steps.indexOf(step));
  const next = () => setStepId(steps[Math.min(steps.length - 1, idx + 1)]!);
  const [signIn, setSignIn] = useState(false);
  const [hasAcct, setHasAcct] = useState(false);
  useEffect(() => { communityConfig().then((c) => setHasAcct(c.enabled && !!(c.google || c.email))); }, []);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const ref = pendingRef();
  const [gift, setGift] = useState<number | null>(null); // months, when the link carries a gift code
  useEffect(() => { if (ref) checkCode(ref).then((r) => setGift(r.kind === 'gift' && r.valid ? r.months ?? 3 : null)); }, [ref]);
  const credits = useFishCredits();
  const lakeFish = useLakeSpecies();
  // several fish and methods can be chosen (most anglers fish for more than one)
  const [fishes, setFishes] = useState<SpeciesId[]>(app.target && app.target !== 'all' ? [app.target] : []);
  const [methods, setM] = useState<Method[]>(getAngler().methods.length < METHODS.length ? getAngler().methods : []);
  const closedNow = (f: SpeciesId) => { const r = lake?.rules.find((x) => x.species === SPECIES_TR[f]); return !!r && (r.protectedAllYear || inClosedSeason(r, Date.now())); };

  const useGps = () => {
    if (!navigator.geolocation) { onMap(); return; }
    setBusy(true); setMsg(t('m.locating'));
    navigator.geolocation.getCurrentPosition(async (p) => {
      const { latitude: lat, longitude: lng } = p.coords;
      const f = await findNearestLake(lat, lng).catch(() => null);
      setBusy(false);
      if (!f) { setMsg(t('w.noLakeNear')); return; }
      // snap to the nearest bank so the spot is on the shore, not in a car park
      const s = f.d > 30 ? nearestShore(f.lake.poly, lat, lng) : { lat, lng };
      const spot = { id: `s-${Date.now().toString(36)}`, name: t('m.autoName', { lake: f.lake.name }), lat: +s.lat.toFixed(6), lng: +s.lng.toFixed(6), cantonChecked: true, fav: true };
      app.addSpot(spot); app.selectSpot(spot.id);
      setMsg(''); setStepId('fish');
    }, (e) => {
      setBusy(false);
      if (e.code === 1) { onMap(); return; } // location refused: no error text, straight to the map ("tap a spot on the bank")
      setMsg(e.code === 3 ? t('m.geoSlow') : t('m.geoErr', { e: e.message }));
    }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60e3 }); // a rough fix is enough to find the nearest lake, and it is fast indoors
  };
  const saveFish = (list: SpeciesId[]) => {
    app.setTarget(list.length ? list[0]! : 'all');
    const have = getAngler().targets;
    for (const f of list) if (!have.includes(SPECIES_TR[f])) toggleTarget(SPECIES_TR[f]);
  };
  const finish = () => { done(); onClose(); };

  return (
    <div className="sheet-bg welcome-bg">
      <div className={`sheet welcome ws-${step}`} role="dialog" aria-label={t('w.title')}>
        <div className="w-top">
          <span className="w-brand"><img src="/icons/icon.svg" alt="" width="30" height="30" />Bisszyt</span>
          <LangPicker compact />
          {step !== 'result' && <button className="linkbtn w-skipall" onClick={finish}>{t('tour.skip')}</button>}
        </div>
        <div className="w-dots" aria-label={t('w.step', { n: idx + 1, m: steps.length })}>{steps.map((s, i) => <i key={s} className={i === idx ? 'on' : i < idx ? 'done' : ''} />)}</div>

        {step === 'promise' && <>
          <div className="w-hero"><img src="/art/rig/dropshot.webp" alt="" width="640" height="360" /><SwissBadge /></div>
          <h2>{t('w.title')}</h2>
          <ul className="w-icons">
            <li><IcClock size={20} /><span>{t('w.i1')}</span></li>
            <li><IcFish size={20} /><span>{t('w.i2')}</span></li>
            <li><IcShield size={20} /><span>{t('w.i3')}</span></li>
          </ul>
          {ref && <p className="alert alert-iyi small w-ref">{gift ? t('gift.welcome', { n: gift }) : t('w.invited', { code: ref })}</p>}
          <button className="btn w-btn" onClick={next}>{t('w.start')}</button>
          {hasAcct && !getMe() && <button className="linkbtn w-login" onClick={() => setSignIn(true)}>{t('w.haveAccount')}</button>}
          <p className="pn-legend">{t('w.free')}</p>
          {signIn && <SignIn onDone={() => { setSignIn(false); if (app.spots.some((x) => !x.builtin)) finish(); else next(); }} onClose={() => setSignIn(false)} />}
        </>}

        {step === 'spot' && <>
          <LakeArt />
          <h2>{t('w.spotT')}</h2>
          <p className="w-lead">{t('w.spotB')}</p>
          <button className="btn w-btn" onClick={useGps} disabled={busy}><IcLocate size={18} /> {t('w.gps')}</button>
          <button className="btn-ghost w-btn" onClick={onMap}><IcMap size={18} /> {t('w.map')}</button>
          {msg && <p className="small muted" role="status">{msg}</p>}
        </>}

        {step === 'fish' && <>
          <h2>{t('w.fishT')}</h2>
          <div className="w-fishpics" role="group" aria-label={t('w.fishT')}>
            {(lakeFish.length ? lakeFish : ALL_SPECIES).map((f) => {
              const on = fishes.includes(f);
              return (
                <button key={f} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setFishes(on ? fishes.filter((x) => x !== f) : [...fishes, f])}>
                  <FishPhoto id={SPECIES_TR[f]} credits={credits} /><span>{t(fishKey(f))}</span>
                  {closedNow(f) && <small className="w-closed">{t('lr.closedNow')}</small>}
                  {on && <i className="w-tick"><IcCheck size={12} /></i>}
                </button>
              );
            })}
          </div>
          <button className="btn w-btn" onClick={() => { saveFish(fishes); next(); }}>{t('tour.next')}</button>
          <button className="linkbtn w-alt" onClick={() => { saveFish([]); next(); }}>{t('w.dontKnow')}</button>
        </>}

        {step === 'method' && <>
          <h2>{t('am.methodsT')}</h2>
          <div className="w-methods" role="group" aria-label={t('am.methodsT')}>
            {METHODS.map((m) => {
              const on = methods.includes(m);
              return <button key={m} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setM(on ? methods.filter((x) => x !== m) : [...methods, m])}><span className="w-mpic">{METHOD_PIC[m]}</span><span>{t(`am.m.${m}` as TKey)}</span>{on && <i className="w-tick"><IcCheck size={12} /></i>}</button>;
            })}
          </div>
          <button className="btn w-btn" onClick={() => { if (methods.length) setMethods(methods); next(); }}>{t('tour.next')}</button>
          <button className="linkbtn w-alt" onClick={next}>{t('w.anyMethod')}</button>
        </>}

        {step === 'permit' && lake && <>
          <h2>{t('am.permitQ', { lake: lake.name })}</h2>
          <div className="w-permit2">
            {(['patent', 'free'] as const).map((p: Permit) => <button key={p} className="btn-ghost w-btn" onClick={() => { setPermit(lake.id, p); next(); }}>{t(p === 'patent' ? 'am.patent' : 'am.free')}</button>)}
          </div>
        </>}

        {step === 'result' && <Result onGo={finish} />}
      </div>
    </div>
  );
}

/** The first real answer: today (or the next fishable day) at this place — score, best window, fish + rig, three baits. */
function Result({ onGo }: { onGo: () => void }) {
  const app = useApp();
  const { t } = useI18n();
  const dayName = useDayName();
  const present = useLakeSpecies();
  const tgt = app.target !== 'all' && present.includes(app.target) ? app.target : undefined;
  const best = useBestByHour(tgt);
  const f = app.forecast.data;
  const water = app.waterTempAt(Date.now());
  const day = groupDays(best).slice(0, 3).map((d) => ({ d, ds: dayScore(d.items.map((b) => b.s)) })).find((x) => x.ds.bestT != null) ?? null;
  const picks = useRigNow(day?.ds.bestT ?? null, { knownRulesOnly: true });
  const pick = picks[0] ?? null;
  // each source is ticked when its data is really here (a short stagger only so the eye can follow)
  const [shown, setShown] = useState(0);
  useEffect(() => { const id = setInterval(() => setShown((n) => Math.min(3, n + 1)), 450); return () => clearInterval(id); }, []);
  const src = [{ k: 'w.src1' as const, ok: !!f }, { k: 'w.src2' as const, ok: water != null }, { k: 'w.src3' as const, ok: !!app.lakeInfo }];
  const [waited, setWaited] = useState(false);
  useEffect(() => { const id = setTimeout(() => setWaited(true), 9000); return () => clearTimeout(id); }, []);
  const failed = !f && (app.forecast.status === 'error' || waited);
  const ready = !!f && !!day && shown >= 3;
  const good = day ? ranges(day.d.items, (h) => !h.blocked && h.score >= 65) : [];
  const bh = day?.ds.bestT != null ? zurichParts(day.ds.bestT).hour : null;
  const win = good.find((r) => bh != null && bh >= r.from && bh < r.to) ?? good[0];
  const spot = app.spot.builtin ? t('spot.main') : app.spot.name;
  const month = Number(zurichParts(day?.ds.bestT ?? Date.now()).date.slice(5, 7));

  if (failed) return (<>
    <h2>{t('w.resFail')}</h2>
    <button className="btn w-btn" onClick={() => { setWaited(false); app.refresh(); }}>{t('err.retry')}</button>
    <button className="linkbtn w-alt" onClick={onGo}>{t('tour.skip')}</button>
  </>);
  return (<>
    <h2>{ready ? t('w.resT', { day: dayName(day!.d.date), spot }) : t('w.resLoading')}</h2>
    <ul className="w-src">
      {src.map((x, i) => <li key={x.k} className={i < shown && x.ok ? 'ok' : ''}><i>{i < shown && x.ok ? <IcCheck size={12} /> : null}</i><span>{t(x.k)}</span></li>)}
    </ul>
    {ready && <div className="w-res">
      <div className="w-res-top">
        <span className={`w-res-sc t-${scoreLevel(day!.ds.score, false)}`}>{ten(day!.ds.score)}<small>/10</small></span>
        <span className="w-res-txt">
          <b>{win ? t('w.resBest', { range: rangeTxt(win) }) : t('ta.noWindow')}</b>
          {pick && <span>{t(spKey(pick.sp))} · {t(`tech.${pick.tech}` as TKey)}</span>}
        </span>
      </div>
      {pick && <div className="w-res-baits">
        {picksFor(pick.sp, month).slice(0, 3).map((k, i) => <span key={k} className="bb-tile"><span className="bb-rank">#{i + 1}</span><BaitArt k={k} /><span className="bb-name">{t(`bb.k.${k}` as TKey)}</span></span>)}
      </div>}
      {app.region && !app.lakeInfo && <p className="pn-legend">{app.region.lake ? t('d.noteNoRules', { lake: app.region.lake.name }) : t('d.noteNoLake')}</p>}
    </div>}
    <button className="btn w-btn" onClick={onGo} disabled={!ready && !waited}>{t('w.show')}</button>
    <p className="pn-legend">{t('w.honest')}</p>
  </>);
}
