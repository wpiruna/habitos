import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-700.css';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { todayKey } from './model';
import { loadData, setOnLocalChange, flushPersist, isReady, subscribe } from './store';
import { markPendingAndSchedule, syncNow, getSettings } from './sync';
import { Today } from './Today';
import { Progress } from './Progress';
import { Achievements } from './Achievements';
import { Settings, captureInstall } from './Settings';
import { IconBolt, IconChart, IconTrophy, IconGear, Toaster, requestSave } from './ui';

type Tab = 'hoy' | 'progreso' | 'logros' | 'ajustes';
const TABS: { id: Tab; label: string; icon: () => preact.JSX.Element }[] = [
  { id: 'hoy', label: 'HOY', icon: IconBolt },
  { id: 'progreso', label: 'PROGRESO', icon: IconChart },
  { id: 'logros', label: 'LOGROS', icon: IconTrophy },
  { id: 'ajustes', label: 'AJUSTES', icon: IconGear },
];

function App() {
  const [ready, setReady] = useState(isReady());
  const [tab, setTab] = useState<Tab>('hoy');
  const [dateKey, setDateKey] = useState(todayKey());
  const [lastToday, setLastToday] = useState(todayKey());

  useEffect(() => {
    const off = subscribe(() => setReady(isReady()));
    setReady(isReady()); // por si los datos cargaron antes de suscribirnos
    return off;
  }, []);

  // Si la app se queda abierta y cambia el día, pasar al nuevo "hoy".
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        const t = todayKey();
        if (t !== lastToday) { if (dateKey === lastToday) setDateKey(t); setLastToday(t); }
        if (getSettings()) syncNow();
      } else {
        flushPersist();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [dateKey, lastToday]);

  const go = (t: Tab) => { setTab(t); window.scrollTo(0, 0); };
  const tabBtn = (t: (typeof TABS)[number]) => (
    <button key={t.id} class={`tab ${tab === t.id ? 'on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
      <t.icon />{t.label}
    </button>
  );
  if (!ready) return <div class="loading">HÁBITOS</div>;

  return (
    <>
      {tab === 'hoy' ? <Today dateKey={dateKey} setDateKey={setDateKey} goSettings={() => go('ajustes')} /> : null}
      {tab === 'progreso' ? <Progress goSettings={() => go('ajustes')} /> : null}
      {tab === 'logros' ? <Achievements goSettings={() => go('ajustes')} /> : null}
      {tab === 'ajustes' ? <Settings /> : null}
      <svg width="0" height="0" style={{ position: 'absolute' }} aria-hidden="true">
        <defs><pattern id="hex" width="56" height="97" patternUnits="userSpaceOnUse"><path d="M28 0 56 16v33L28 65 0 49V16zM28 65v32" fill="none" stroke="#1C2A5C" stroke-width="1.5" /></pattern></defs>
      </svg>
      <nav class="tabbar" aria-label="Secciones">
        <div class="inner">
          {TABS.slice(0, 2).map(tabBtn)}
          <div class="core-slot">
            <button class="core" aria-label="Guardar entrenamiento" onClick={() => { if (tab !== 'hoy') go('hoy'); requestSave(); }}>
              <svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill="#1A0C00" /></svg>
              GUARDAR
            </button>
          </div>
          {TABS.slice(2).map(tabBtn)}
        </div>
      </nav>
      <Toaster />
    </>
  );
}

captureInstall();
setOnLocalChange(markPendingAndSchedule);
window.addEventListener('online', () => { if (getSettings()) syncNow(); });
loadData().then(() => {
  if (getSettings()) syncNow();
  navigator.storage?.persist?.().catch(() => {});
});
registerSW({ immediate: true });
render(<App />, document.getElementById('app')!);
