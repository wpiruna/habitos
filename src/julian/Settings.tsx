import { useState } from 'preact/hooks';
import { useData, updateConfig } from '../core/store';
import { Header, toast } from '../core/ui';
import { SyncSection, Install, Backup, WeeklyGoals, HabitsEditor, Preferences, DangerZone, Version } from '../core/settings';

function Activities() {
  const data = useData();
  const [name, setName] = useState('');
  return (
    <section class="card">
      <h2 class="h2">ACTIVIDADES AERÓBICAS</h2>
      <div class="chips-free">
        {data.config.activities.map((a) => (
          <button key={a} class="chip" aria-label={`Quitar ${a}`} onClick={() => {
            const i = data.config.activities.indexOf(a);
            updateConfig((c) => { c.activities = c.activities.filter((x) => x !== a); });
            toast(`«${a}» quitada`, { action: { label: 'Deshacer', run: () => updateConfig((c) => { if (!c.activities.includes(a)) c.activities.splice(Math.min(i, c.activities.length), 0, a); }) } });
          }}>{a} ×</button>
        ))}
      </div>
      <form class="addrow" onSubmit={(e) => {
        e.preventDefault();
        const n = name.trim();
        if (!n || data.config.activities.includes(n)) return;
        updateConfig((c) => { c.activities.push(n); });
        setName('');
      }}>
        <input class="field" placeholder="Pádel, remo…" aria-label="Nueva actividad" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        <button class="btn" type="submit">Añadir</button>
      </form>
    </section>
  );
}

export function Settings() {
  return (
    <div class="app">
      <Header title="AJUSTES" onSync={() => document.getElementById('sync')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      <SyncSection />
      <section class="card">
        <h2 class="h2">Instalar la app</h2>
        <Install />
      </section>
      <Backup />
      <WeeklyGoals />
      <HabitsEditor />
      <Activities />
      <Preferences weightGoal />
      <DangerZone />
      <Version />
    </div>
  );
}
