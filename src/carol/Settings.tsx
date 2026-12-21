import { Header } from '../core/ui';
import { SyncSection, Install, Backup, WeeklyGoals, HabitsEditor, Preferences, DangerZone, Version } from '../core/settings';

export function Settings() {
  return (
    <div class="app">
      <Header title="Ajustes" onSync={() => document.getElementById('sync')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      <SyncSection />
      <section class="card">
        <h2 class="h2">Instalar la app</h2>
        <Install />
      </section>
      <Backup />
      <WeeklyGoals />
      <HabitsEditor />
      <Preferences />
      <DangerZone />
      <Version />
    </div>
  );
}
