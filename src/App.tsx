import { getCustom } from './lib/custom';
import { lazy, Suspense, useEffect, useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { DataCtx, useAppDataProvider } from './hooks/useData';
import { I18nProvider, useI18n } from './i18n';
import { ErrorBoundary } from './components/ErrorBoundary';
import SpotBar from './components/SpotBar';
import { HourSheet } from './components/sheets';
import QuickCatch, { openQuickCatch } from './components/QuickCatch';
import Me from './features/Me';
import type { Draft } from './features/Community';
import { IcPeople, IcGear, IcMap, IcPlus, IcUser, IcWind } from './components/icons';
import Settings from './components/Settings';
import Dashboard from './features/Dashboard';
import Forecast from './features/Forecast';
import Fishing, { setGuideStart } from './features/Fishing';
import BestBaits from './components/BestBaits';
import { onOpenSettings } from './lib/ui';
import More from './features/More';
import Welcome, { welcomed } from './components/Welcome';
import { markActiveDay } from './lib/profile';
import { activity, redeemPending, captureRef, communityConfig, loadMe, queuePost, sharedPost, signInEmailLink } from './services/community';
import { useUnseen } from './features/Community';
import { linkCurrentSub } from './services/push';
import Gate from './components/Gate';
import TrialBanner from './components/TrialBanner';
import Tour from './components/Tour';
import { tourDone } from './lib/journey';
import { startAccountSync } from './lib/accountSync';

// the map (Leaflet) is fetched when the map tab is first opened
const MapView = lazy(() => import('./features/MapView'));
captureRef();
/**
 * New versions install by themselves (the service worker takes over at once). The page switches to it without a button:
 * right away if nobody is typing, otherwise as soon as the app goes to the background — so a half-written comment is never lost.
 */
if ('serviceWorker' in navigator) {
  let pending = false;
  const busy = () => { const a = document.activeElement; return !!a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.tagName === 'SELECT') || !!document.querySelector('.sheet'); };
  const go = () => { if (pending && (document.visibilityState === 'hidden' || !busy())) location.reload(); };
  const hadController = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (!hadController) return; pending = true; go(); });
  document.addEventListener('visibilitychange', go);
  document.addEventListener('focusout', () => setTimeout(go, 500));
}
/** A community notification opens the app on the Community tab (?open=community, taken out of the address bar). */
const openCommunity = (() => {
  try { const u = new URL(location.href); if (u.searchParams.get('open') !== 'community') return false; u.searchParams.delete('open'); history.replaceState(null, '', u.pathname + u.search + u.hash); return true; } catch { return false; }
})();
/** Sign-in link from the e-mail (?login=…): taken out of the address bar at once so it is not kept in history. */
const loginToken = (() => {
  const u = new URL(location.href); const tk = u.searchParams.get('login');
  if (!tk) return null;
  u.searchParams.delete('login'); history.replaceState(null, '', u.pathname + u.search + u.hash);
  return /^[A-Za-z0-9_-]{20,80}$/.test(tk) ? tk : null;
})();

/** Bottom bar: Prognose · Karte · ＋ (catch) · Community · Du. Prognose holds today, the 10 days and the guide. */
const TABS = [
  { id: 'panel', key: 'tab.forecast', Icon: IcWind },
  { id: 'harita', key: 'tab.map', Icon: IcMap },
  { id: 'diger', key: 'cm.tab', Icon: IcPeople },
  { id: 'du', key: 'tab.me', Icon: IcUser },
] as const;
type PView = 'heute' | 'tage' | 'koeder' | 'guide';
type Tab = (typeof TABS)[number]['id'];
const startOf = (): { tab: Tab; pv: PView } => {
  const st = getCustom().start;
  return st === 'tahmin' ? { tab: 'panel', pv: 'tage' } : st === 'balik' ? { tab: 'panel', pv: 'guide' } : st === 'harita' ? { tab: 'harita', pv: 'heute' } : { tab: 'panel', pv: 'heute' };
};

function Shell() {
  const { t } = useI18n();
  const [tab, setTab] = useState<Tab>(() => (sharedPost() || openCommunity ? 'diger' : startOf().tab)); // own start view (Mein Bisszyt); a shared catch link or a community notification opens the community
  const [pv, setPv] = useState<PView>(() => startOf().pv);
  const [draft, setDraft] = useState<Draft | null>(null);
  useEffect(() => {
    if (!('serviceWorker' in navigator)) return;
    const f = (e: MessageEvent) => { if ((e.data as { type?: string; url?: string })?.type === 'open' && String((e.data as { url?: string }).url).includes('open=community')) { setTab('diger'); activity().catch(() => undefined); } };
    navigator.serviceWorker.addEventListener('message', f);
    return () => navigator.serviceWorker.removeEventListener('message', f);
  }, []);
  const unseen = useUnseen();
  const data = useAppDataProvider();
  const [welcome, setWelcome] = useState(() => !welcomed());
  const [wPick, setWPick] = useState(false); // welcome step 2 → choosing the spot on the map, then back to step 3
  const [wStep, setWStep] = useState(0);
  const [tour, setTour] = useState(false);
  // the tour starts once the live panel is on screen (after the welcome, first time only)
  useEffect(() => {
    if (welcome || tourDone() || tab !== 'panel') return;
    const id = setInterval(() => { if (document.querySelector('[data-tour="score"]')) { clearInterval(id); setTour(true); } }, 400);
    const stop = setTimeout(() => clearInterval(id), 20000);
    return () => { clearInterval(id); clearTimeout(stop); };
  }, [welcome, tab]);
  // after the tour one single call to action: the + pulses once ("log your first catch in two taps") until anything is touched
  const [plusHint, setPlusHint] = useState(false);
  useEffect(() => {
    if (!plusHint) return;
    const off = () => setPlusHint(false);
    const id = setTimeout(() => window.addEventListener('pointerdown', off, { once: true }), 300);
    const end = setTimeout(off, 12000);
    return () => { clearTimeout(id); clearTimeout(end); window.removeEventListener('pointerdown', off); };
  }, [plusHint]);
  const [settings, setSettings] = useState(false);
  useEffect(() => onOpenSettings(() => setSettings(true)), []);
  useEffect(() => { window.scrollTo({ top: 0 }); }, [tab]);
  const [loginMsg, setLoginMsg] = useState('');
  useEffect(() => startAccountSync(), []);
  useEffect(() => {
    markActiveDay();
    if (loginToken) signInEmailLink(loginToken).then(() => { setLoginMsg(t('cm.loginOk')); void linkCurrentSub(); }).catch(() => setLoginMsg(t('cm.loginBad')));
    else communityConfig().then((c) => { if (c.enabled) loadMe().then(async (m) => { if (m) { activity().catch(() => undefined); void linkCurrentSub(); await redeemPending(); } }); });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  useRegisterSW({
    onRegisteredSW(_u, r) {
      if (!r) return;
      setInterval(() => r.update(), 60 * 60e3);
      // iPhone home-screen apps resume instead of reloading: look for a new version each time the app comes back.
      document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') r.update().catch(() => undefined); });
    },
  });

  return (
    <DataCtx.Provider value={data}>
      <div className="app">
        {tab === 'panel' && <header className="top">
          <div className="top-l">
            {/* each page names itself (no brand line, no "updated" line: data refreshes on its own) */}
            {/* Fishbrain-like: no big page title; the forecast shows the spot right in the header */}
            <h1 className="sr-only">{t(TABS.find((x) => x.id === tab)?.key ?? 'tab.forecast')}</h1>
            {tab === 'panel' && !wPick && <SpotBar compact onMap={() => setTab('harita')} />}
          </div>
          <div className="top-r">
            <button className="icon-btn" onClick={() => setSettings(true)} aria-label={t('set.title')}><IcGear /></button>
          </div>
        </header>}
        {loginMsg && <div className="banner" role="status">{loginMsg}<button onClick={() => setLoginMsg('')}>OK</button></div>}
        <TrialBanner />
        <main className={`content ${tab === 'panel' ? '' : 'nohead'}`}>
          <ErrorBoundary name={tab} key={tab}>
            {tab === 'panel' && (
              <div className="stack">
                <div className="utabs" role="tablist">
                  {/* forecast (day chips choose the day) · baits (the favourite part, one tap away) · guide */}
                  {(['heute', 'koeder', 'guide'] as const).map((x) => <button key={x} data-tour={`pv-${x}`} role="tab" aria-selected={pv === x || (x === 'heute' && pv === 'tage')} className={pv === x || (x === 'heute' && pv === 'tage') ? 'on' : ''} onClick={() => { setPv(x); window.scrollTo({ top: 0 }); }}>{t(`pv.${x}`)}</button>)}
                </div>
                {pv === 'heute' && <Dashboard onDays={() => { setPv('tage'); window.scrollTo({ top: 0 }); }} goFish={(v, rig) => { setGuideStart(v ?? 'rigs', rig); setPv('guide'); window.scrollTo({ top: 0 }); }} />}
                {pv === 'tage' && <><button className="pn-link pv-back" onClick={() => setPv('heute')}>‹ {t('pv.heute')}</button><Forecast /></>}
                {pv === 'koeder' && <BestBaits />}
                {pv === 'guide' && <Fishing />}
              </div>
            )}
            {tab === 'harita' && <Suspense fallback={<p className="muted small pad">{t('app.loading')}</p>}><MapView guide={wPick} onOpenPost={(id) => { queuePost(id); setTab('diger'); }} onGuide={(v, rig) => { setGuideStart(v ?? 'rigs', rig); setPv('guide'); setTab('panel'); window.scrollTo({ top: 0 }); }} onChosen={() => { if (wPick) { setWPick(false); setWStep(2); setWelcome(true); setTab('panel'); } }} /></Suspense>}
            {tab === 'diger' && <More onLog={() => setTab('du')} draft={draft} onDraftUsed={() => setDraft(null)} />}
            {tab === 'du' && <Me onSettings={() => setSettings(true)} onShare={(d) => { setDraft(d); setTab('diger'); }} />}
          </ErrorBoundary>
        </main>
        <HourSheet />
        {settings && <Settings onClose={() => setSettings(false)} />}
        {!welcome && <Gate />}
        {tour && !welcome && <Tour onDone={() => { setTour(false); setPlusHint(true); }} />}
        {welcome && <Welcome start={wStep} onMap={() => { setWelcome(false); setWPick(true); setTab('harita'); }} onClose={() => setWelcome(false)} />}
        <QuickCatch fab={false} />
        <nav className="tabs">
          {TABS.map(({ id, key, Icon }, i) => (
            <span key={id} className="tab-slot">
              {i === 2 && plusHint && <span className="plus-hint" role="status">{t('tour.plus')}</span>}
              {i === 2 && <button className={`tab-plus ${plusHint ? 'pulse' : ''}`} data-tour="tab-plus" onClick={openQuickCatch} aria-label={t('qc.button')}><IcPlus size={26} /></button>}
              <button data-tour={`tab-${id}`} className={tab === id ? 'on' : ''} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>
                <Icon size={22} />
                {id === 'diger' && unseen > 0 && tab !== 'diger' && <i className="tab-dot" aria-label={String(unseen)} />}
                <span>{t(key)}</span>
              </button>
            </span>
          ))}
        </nav>
      </div>
    </DataCtx.Provider>
  );
}

export default function App() {
  return <I18nProvider><Shell /></I18nProvider>;
}
