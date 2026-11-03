import { useState } from 'react';
import { useRegisterSW } from 'virtual:pwa-register/react';
import { useAppData } from './hooks/useData';
import Dashboard from './features/Dashboard';
import Forecast from './features/Forecast';
import Fishing from './features/Fishing';
import MapView from './features/MapView';
import More from './features/More';

const TABS = [
  { id: 'panel', label: 'Panel', icon: '◉' },
  { id: 'tahmin', label: 'Tahmin', icon: '≋' },
  { id: 'balik', label: 'Balık', icon: '➶' },
  { id: 'harita', label: 'Harita', icon: '⌖' },
  { id: 'diger', label: 'Diğer', icon: '☰' },
] as const;
type Tab = (typeof TABS)[number]['id'];

export default function App() {
  const [tab, setTab] = useState<Tab>('panel');
  const data = useAppData();
  const { needRefresh: [needRefresh], updateServiceWorker } = useRegisterSW();

  return (
    <div className="app">
      <header className="top">
        <div>
          <div className="brand">AU Fish</div>
          <div className="sub">Au Limanı · Zürichsee</div>
        </div>
        <button className="btn-ghost" onClick={data.refresh} disabled={data.refreshing} aria-label="Yenile">
          {data.refreshing ? '…' : '↻'}
        </button>
      </header>
      {needRefresh && (
        <div className="banner">
          Yeni sürüm hazır. <button onClick={() => updateServiceWorker(true)}>Güncelle</button>
        </div>
      )}
      <main className="content">
        {tab === 'panel' && <Dashboard data={data} />}
        {tab === 'tahmin' && <Forecast data={data} />}
        {tab === 'balik' && <Fishing data={data} />}
        {tab === 'harita' && <MapView />}
        {tab === 'diger' && <More data={data} />}
      </main>
      <nav className="tabs">
        {TABS.map((t) => (
          <button key={t.id} className={tab === t.id ? 'on' : ''} onClick={() => setTab(t.id)}>
            <span className="ti">{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}
