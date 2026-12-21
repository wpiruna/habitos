import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/bangers/latin-400.css';
import '@fontsource/rubik/latin-400.css';
import '@fontsource/rubik/latin-500.css';
import '@fontsource/rubik/latin-700.css';
import '@fontsource/rubik/latin-800.css';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { todayKey } from '../core/model';
import { loadData, setOnLocalChange, setOnSaveError, flushPersist, isReady, subscribe } from '../core/store';
import { markPendingAndSchedule, syncNow, getSettings } from '../core/sync';
import { Today } from './Today';
import { Progress } from './Progress';
import { Achievements } from './Achievements';
import { Settings } from './Settings';
import { IconBolt, IconChart, IconTrophy, IconGear, Toaster, DialogHost, requestSave, toast, ask } from '../core/ui';
import { captureInstall } from '../core/settings';
import { setProfile } from '../core/profile';
import { julian } from './profile';
import { AppIcon } from './art';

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
        // Si hay versión nueva, se instala ahora que la app no está a la vista
        if (applyUpdate) flushPersist().then(() => applyUpdate?.(true));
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
  if (!ready) return <div class="loading" role="status"><AppIcon size={72} /><span>HÁBITOS</span></div>;

  return (
    <>
      <main>
        {tab === 'hoy' ? <Today dateKey={dateKey} setDateKey={setDateKey} goSettings={() => go('ajustes')} /> : null}
        {tab === 'progreso' ? <Progress goSettings={() => go('ajustes')} /> : null}
        {tab === 'logros' ? <Achievements goSettings={() => go('ajustes')} /> : null}
        {tab === 'ajustes' ? <Settings /> : null}
      </main>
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
      <DialogHost />
    </>
  );
}

setProfile(julian);
captureInstall();
setOnLocalChange(markPendingAndSchedule);
window.addEventListener('online', () => { if (getSettings()) syncNow(); });
loadData().then(() => {
  if (getSettings()) syncNow();
  navigator.storage?.persist?.().catch(() => {});
});
// Versiones nuevas: nunca recargar mientras usas la app. Se ofrece «Actualizar»
// y, si no, se instala sola la próxima vez que la app pase a segundo plano.
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    applyUpdate = updateSW;
    toast('Hay una versión nueva de Hábitos', { ms: 15000, action: { label: 'Actualizar', run: () => { flushPersist().then(() => updateSW(true)); } } });
  },
});
setOnSaveError(() => {
  ask({
    title: 'No se pueden guardar los datos',
    body: 'Este navegador no deja guardar (¿modo privado o sin espacio?). Lo que marques ahora se perderá al cerrar. Abre la app en una ventana normal o libera espacio.',
    ok: 'Entendido', cancel: null, danger: true,
  });
});
render(<App />, document.getElementById('app')!);
