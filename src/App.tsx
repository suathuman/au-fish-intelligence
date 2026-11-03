import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { DataCtx, useAppDataProvider } from './hooks/useData';
import { ErrorBoundary } from './components/ErrorBoundary';
import SpotBar from './components/SpotBar';
import { HourSheet } from './components/sheets';
import QuickCatch from './components/QuickCatch';
import Dashboard from './features/Dashboard';
import Forecast from './features/Forecast';
import Fishing from './features/Fishing';
import MapView from './features/MapView';
import More from './features/More';
import { ageTr } from './lib/time';

const TABS = [
  { id: 'panel', label: 'Panel', icon: '◉' },
  { id: 'tahmin', label: 'Tahmin', icon: '≋' },
  { id: 'balik', label: 'Balık', icon: '➶' },
  { id: 'harita', label: 'Harita', icon: '⌖' },
  { id: 'diger', label: 'Kayıt+', icon: '☰' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function App() {
  const [tab, setTab] = useState<Tab>('panel');
  const data = useAppDataProvider();
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW({
    onRegisteredSW(_u, r) { if (r) setInterval(() => r.update(), 60 * 60e3); },
  });

  return (
    <DataCtx.Provider value={data}>
      <div className="app">
        <header className="top">
          <div className="top-l">
            <div className="brand">AU Fish</div>
            <div className="sub">{data.lastRefresh ? `Güncellendi ${ageTr(data.lastRefresh)}` : 'Yükleniyor…'} · oto 10 dk</div>
          </div>
          <button className="btn-ghost" onClick={data.refresh} disabled={data.refreshing} aria-label="Yenile">
            <span className={data.refreshing ? 'spin' : ''}>↻</span>
          </button>
        </header>
        {needRefresh && (
          <div className="banner">Yeni sürüm hazır. <button onClick={() => updateServiceWorker(true)}>Güncelle</button></div>
        )}
        {tab !== 'diger' && <SpotBar onMap={() => setTab('harita')} />}
        <main className="content">
          <ErrorBoundary name={tab} key={tab}>
            {tab === 'panel' && <Dashboard goFish={() => setTab('balik')} />}
            {tab === 'tahmin' && <Forecast />}
            {tab === 'balik' && <Fishing />}
            {tab === 'harita' && <MapView />}
            {tab === 'diger' && <More />}
          </ErrorBoundary>
        </main>
        <HourSheet />
        {tab !== 'diger' && <QuickCatch />}
        <nav className="tabs">
          {TABS.map((t) => (
            <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
              <span className="ti">{t.icon}</span>
              <span>{t.label}</span>
            </button>
          ))}
        </nav>
      </div>
    </DataCtx.Provider>
  );
}
