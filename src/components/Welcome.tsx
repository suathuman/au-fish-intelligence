import SwissBadge from './SwissBadge';
import { useEffect, useState } from 'react';
import { useApp } from '../hooks/useData';
import { useI18n } from '../i18n';
import LangPicker from './LangPicker';
import JourneyStatus from './JourneyStatus';
import { findNearestLake } from '../region/region';
import { nearestShore } from '../region/geometry';
import { IcLocate, IcMap, IcCheck } from './icons';
import { getProfile, saveProfile } from '../lib/profile';
import { checkCode, communityConfig, getMe, pendingRef } from '../services/community';
import { SignIn } from '../features/Community';
import type { SpeciesId } from '../fishing/rules';
import type { TKey } from '../i18n/tr';
import { ALL_SPECIES, SPECIES_TR } from '../fishing/engine';
import { METHODS, getAngler, setMethods, setPermit, toggleTarget, type Method, type Permit } from '../lib/angler';
import { FishPhoto, useFishCredits } from './fishPhoto';
import BaitArt from './BaitArt';
import { RigDrawing } from './Rigs';
import { useLakeSpecies } from './day';

/** A picture for each method, so the question is answered by looking. */
const METHOD_PIC: Record<Method, JSX.Element> = {
  natural: <BaitArt k="worm" size={64} />, soft: <BaitArt k="shad" size={64} />, finesse: <RigDrawing id="dropshot" />,
  hard: <BaitArt k="wobbler" size={64} />, deadbait: <BaitArt k="deadbait" size={64} />,
};

const KEY = 'aufish:welcomed';
export const welcomed = () => { try { return localStorage.getItem(KEY) === '1'; } catch { return true; } };
const done = () => { try { localStorage.setItem(KEY, '1'); } catch { /* ignore */ } };
const fishKey = (f: SpeciesId | 'all'): TKey => (f === 'all' ? 'w.fishAll' : (`sp.${SPECIES_TR[f]}` as TKey));

/**
 * First run in three short steps — value first, no account, no card:
 *  1 the promise (what Bisszyt does, from which Swiss data)  2 where you fish (GPS → nearest shore, or the map)
 *  3 what you fish for + your first name (optional, only so we can greet you)  → the live panel, then the tour.
 */
export default function Welcome({ onMap, onClose, start = 0 }: { onMap: () => void; onClose: () => void; start?: number }) {
  const app = useApp();
  const { t } = useI18n();
  const [step, setStep] = useState(start);
  const [signIn, setSignIn] = useState(false);
  const [hasAcct, setHasAcct] = useState(false);
  useEffect(() => { communityConfig().then((c) => setHasAcct(c.enabled && !!(c.google || c.email))); }, []);
  const [msg, setMsg] = useState('');
  const [busy, setBusy] = useState(false);
  const [fish, setFish] = useState<SpeciesId | 'all'>(app.target ?? 'all');
  const [name, setName] = useState(getProfile()?.name ?? '');
  const ref = pendingRef();
  const [gift, setGift] = useState<number | null>(null); // months, when the link carries a gift code
  useEffect(() => { if (ref) checkCode(ref).then((r) => setGift(r.kind === 'gift' && r.valid ? r.months ?? 3 : null)); }, [ref]);
  const [permit, setP] = useState<Permit | null>(null);
  const credits = useFishCredits();
  const lakeFish = useLakeSpecies();
  // several fish and methods can be chosen (most anglers fish for more than one)
  const [fishes, setFishes] = useState<SpeciesId[]>(app.target && app.target !== 'all' ? [app.target] : []);
  const [methods, setM] = useState<Method[]>(getAngler().methods.length < METHODS.length ? getAngler().methods : []);
  const lake = app.lakeInfo;

  const useGps = () => {
    if (!navigator.geolocation) { setMsg(t('m.noGeo')); return; }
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
      setMsg(''); setStep(2);
    }, (e) => { setBusy(false); setMsg(e.code === 1 ? t('m.geoDenied') : e.code === 3 ? t('m.geoSlow') : t('m.geoErr', { e: e.message })); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 5 * 60e3 }); // a rough fix is enough to find the nearest lake, and it is fast indoors
  };
  const finish = () => {
    app.setTarget(fishes.length === 1 ? fishes[0]! : fishes.length ? fishes[0]! : fish);
    const have = getAngler().targets;
    for (const f of fishes) if (!have.includes(SPECIES_TR[f])) toggleTarget(SPECIES_TR[f]);
    if (methods.length) setMethods(methods);
    if (lake && permit) setPermit(lake.id, permit);
    const n = name.trim();
    if (n && !getProfile()) saveProfile({ name: n, email: '', phone: '', showPhone: false, spot: '', photo: null });
    done(); onClose();
  };

  return (
    <div className="sheet-bg welcome-bg">
      <div className="sheet welcome" role="dialog" aria-label={t('w.title')}>
        <div className="w-top"><span className="w-brand"><img src="/icons/icon.svg" alt="" width="34" height="34" />Bisszyt</span><LangPicker compact /></div>
        <div className="w-dots" aria-label={t('w.step', { n: step + 1 })}>{[0, 1, 2].map((i) => <i key={i} className={i === step ? 'on' : i < step ? 'done' : ''} />)}</div>

        {step === 0 && <>
          <SwissBadge />
          <h2>{t('w.title')}</h2>
          <p className="w-lead">{t('w.lead')}</p>
          <ul className="w-list">
            {(['w.b1', 'w.b2', 'w.b3', 'w.b4'] as const).map((k) => <li key={k}><IcCheck size={16} /><span>{t(k)}</span></li>)}
          </ul>
          {ref && <p className="alert alert-iyi small w-ref">{gift ? t('gift.welcome', { n: gift }) : t('w.invited', { code: ref })}</p>}
          <button className="btn w-btn" onClick={() => setStep(1)}>{t('w.start')}</button>
          {hasAcct && !getMe() && <button className="linkbtn w-login" onClick={() => setSignIn(true)}>{t('w.haveAccount')}</button>}
          <p className="pn-legend">{t('w.free')}</p>
          <JourneyStatus compact />
          {signIn && <SignIn onDone={() => { setSignIn(false); setStep(1); }} onClose={() => setSignIn(false)} />}
        </>}

        {step === 1 && <>
          <h2>{t('w.spotT')}</h2>
          <p className="w-lead">{t('w.spotB')}</p>
          <button className="btn w-btn" onClick={useGps} disabled={busy}><IcLocate size={18} /> {t('w.gps')}</button>
          <button className="btn-ghost w-btn" onClick={() => { app.setTarget(fish); onMap(); }}><IcMap size={18} /> {t('w.map')}</button>
          {msg && <p className="small muted">{msg}</p>}
          <p className="pn-legend">{t('w.honest')}</p>
        </>}

        {step === 2 && <>
          <h2>{t('w.fishT')}</h2>
          <p className="w-lead">{t('w.fishB')}</p>
          <div className="w-fishpics" role="group" aria-label={t('w.fishT')}>
            {(lakeFish.length ? lakeFish : ALL_SPECIES).map((f) => {
              const on = fishes.includes(f);
              return (
                <button key={f} aria-pressed={on} className={on ? 'on' : ''} onClick={() => { setFishes(on ? fishes.filter((x) => x !== f) : [...fishes, f]); setFish(f); }}>
                  <FishPhoto id={SPECIES_TR[f]} credits={credits} /><span>{t(fishKey(f))}</span>{on && <i className="w-tick"><IcCheck size={12} /></i>}
                </button>
              );
            })}
          </div>
          <p className="w-q">{t('am.methodsT')}</p>
          <div className="w-methods" role="group" aria-label={t('am.methodsT')}>
            {METHODS.map((m) => {
              const on = methods.includes(m);
              return <button key={m} aria-pressed={on} className={on ? 'on' : ''} onClick={() => setM(on ? methods.filter((x) => x !== m) : [...methods, m])}><span className="w-mpic">{METHOD_PIC[m]}</span><span>{t(`am.m.${m}` as TKey)}</span>{on && <i className="w-tick"><IcCheck size={12} /></i>}</button>;
            })}
          </div>
          {lake?.free.allowed === true && <>
            <p className="w-q">{t('am.permitQ', { lake: lake.name })}</p>
            <div className="w-fish w-permit" role="radiogroup" aria-label={t('am.permitQ', { lake: lake.name })}>
              {(['patent', 'free'] as const).map((p) => <button key={p} role="radio" aria-checked={permit === p} className={permit === p ? 'on' : ''} onClick={() => setP(permit === p ? null : p)}>{t(p === 'patent' ? 'am.patent' : 'am.free')}</button>)}
            </div>
          </>}
          <label className="w-name">{t('w.nameL')}<input value={name} onChange={(e) => setName(e.target.value)} placeholder={t('w.namePh')} autoComplete="given-name" maxLength={40} enterKeyHint="go" onKeyDown={(e) => { if (e.key === 'Enter') finish(); }} /></label>
          <button className="btn w-btn" onClick={finish}>{t('w.go')}</button>
          <p className="pn-legend">{t('w.nameWhy')}</p>
        </>}
      </div>
    </div>
  );
}
