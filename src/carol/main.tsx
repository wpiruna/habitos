import { render } from 'preact';
import { useEffect, useState } from 'preact/hooks';
import '@fontsource/fraunces/latin-600.css';
import '@fontsource/fraunces/latin-600-italic.css';
import '@fontsource/nunito/latin-500.css';
import '@fontsource/nunito/latin-700.css';
import '@fontsource/nunito/latin-800.css';
import './styles.css';
import { registerSW } from 'virtual:pwa-register';
import { todayKey } from '../core/model';
import { loadData, setOnLocalChange, setOnSaveError, flushPersist, isReady, subscribe } from '../core/store';
import { markPendingAndSchedule, syncNow, getSettings } from '../core/sync';
import { setProfile } from '../core/profile';
import { captureInstall } from '../core/settings';
import { IconChart, IconGear, Toaster, DialogHost, toast, ask } from '../core/ui';
import { carol } from './profile';
import { AppIcon } from './art';
import { Today } from './Today';
import { Todos } from './Todos';
import { Progress } from './Progress';
import { Achievements } from './Achievements';
import { Settings } from './Settings';

const Ico = ({ d }: { d: string }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={d} /></svg>
);
const IconHeart = () => <Ico d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z" />;
const IconList = () => <Ico d="M4 6.5l1.5 1.5L8 5M4 13l1.5 1.5L8 11.5M4 19.5l1.5 1.5L8 18M12 6.5h8M12 13h8M12 19.5h8" />;
const IconFlower = () => <Ico d="M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6zM12 9c0-3 1-5 0-6-1 1 0 3 0 6zM12 9V4M9.2 11.1 4.8 9.6M14.8 11.1l4.4-1.5M10.2 14.6 7.5 18.4M13.8 14.6l2.7 3.8" />;

type Tab = 'hoy' | 'pendientes' | 'progreso' | 'logros' | 'ajustes';
const TABS: { id: Tab; label: string; icon: () => preact.JSX.Element }[] = [
  { id: 'hoy', label: 'Hoy', icon: IconHeart },
  { id: 'pendientes', label: 'Pendientes', icon: IconList },
  { id: 'progreso', label: 'Progreso', icon: IconChart },
  { id: 'logros', label: 'Logros', icon: IconFlower },
  { id: 'ajustes', label: 'Ajustes', icon: IconGear },
];

function App() {
  const [ready, setReady] = useState(isReady());
  const [tab, setTab] = useState<Tab>('hoy');
  const [dateKey, setDateKey] = useState(todayKey());
  const [lastToday, setLastToday] = useState(todayKey());

  useEffect(() => {
    const off = subscribe(() => setReady(isReady()));
    setReady(isReady());
    return off;
  }, []);

  // Si la app se queda abierta y cambia el día, pasar al nuevo «hoy»
  useEffect(() => {
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        const t = todayKey();
        if (t !== lastToday) { if (dateKey === lastToday) setDateKey(t); setLastToday(t); }
        if (getSettings()) syncNow();
      } else {
        flushPersist();
        if (applyUpdate) flushPersist().then(() => applyUpdate?.(true));
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [dateKey, lastToday]);

  const go = (t: Tab) => { setTab(t); window.scrollTo(0, 0); };
  if (!ready) return <div class="loading" role="status"><AppIcon size={72} /><span>Hábitos Carol</span></div>;

  return (
    <>
      <main>
        {tab === 'hoy' ? <Today dateKey={dateKey} setDateKey={setDateKey} goSettings={() => go('ajustes')} /> : null}
        {tab === 'pendientes' ? <Todos goSettings={() => go('ajustes')} /> : null}
        {tab === 'progreso' ? <Progress goSettings={() => go('ajustes')} /> : null}
        {tab === 'logros' ? <Achievements goSettings={() => go('ajustes')} /> : null}
        {tab === 'ajustes' ? <Settings /> : null}
      </main>
      <nav class="tabbar" aria-label="Secciones">
        <div class="inner">
          {TABS.map((t) => (
            <button key={t.id} class={`tab ${tab === t.id ? 'on' : ''}`} aria-current={tab === t.id ? 'page' : undefined} onClick={() => go(t.id)}>
              <t.icon />{t.label}
            </button>
          ))}
        </div>
      </nav>
      <Toaster />
      <DialogHost />
    </>
  );
}

setProfile(carol);
captureInstall();
setOnLocalChange(markPendingAndSchedule);
window.addEventListener('online', () => { if (getSettings()) syncNow(); });
loadData().then(() => {
  if (getSettings()) syncNow();
  navigator.storage?.persist?.().catch(() => {});
});
// Versiones nuevas: nunca se recarga mientras la usas; se ofrece «Actualizar»
// y, si no, se instala sola cuando la app pasa a segundo plano.
let applyUpdate: ((reload?: boolean) => Promise<void>) | null = null;
const updateSW = registerSW({
  immediate: true,
  onNeedRefresh() {
    applyUpdate = updateSW;
    toast('Hay una versión nueva de la app', { ms: 15000, action: { label: 'Actualizar', run: () => { flushPersist().then(() => updateSW(true)); } } });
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
