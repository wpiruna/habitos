import { useEffect, useState } from 'preact/hooks';
import { GROUPS, GroupId, Habit, newId, maxPts, activeHabits, dayScore, todayKey, Data, entryLabel } from './model';
import { useData, updateConfig, getData, setData, wipeLocal } from './store';
import { getSettings, saveSettings, syncNow, testConnection, useSync, SyncSettings } from './sync';
import { mergeData, serialize, parse } from './merge';
import { goalLabel } from './stats';
import { Header, Switch, toast, syncText, ask } from './ui';

// ---------- Instalación ----------
let installEvt: any = null;
const installListeners = new Set<() => void>();
export function captureInstall() {
  window.addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installEvt = e; installListeners.forEach((l) => l()); });
}
const isStandalone = () => window.matchMedia('(display-mode: standalone)').matches || (navigator as any).standalone === true;
const isIOS = () => /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function Install() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((v) => v + 1); installListeners.add(l); return () => { installListeners.delete(l); }; }, []);
  if (isStandalone()) return <p class="hint">La app ya está instalada en este dispositivo.</p>;
  if (installEvt) {
    return <button class="btn primary" onClick={async () => { installEvt.prompt(); await installEvt.userChoice; installEvt = null; force((v) => v + 1); }}>Instalar Hábitos</button>;
  }
  if (isIOS()) return <p class="hint">En iPhone: abre esta web en Safari, toca el botón <b>Compartir</b> y elige <b>Añadir a pantalla de inicio</b>.</p>;
  return <p class="hint">En Android (Chrome): menú ⋮ → <b>Instalar aplicación</b>. En el PC (Chrome o Edge): icono de instalar en la barra de direcciones, o menú → <b>Instalar Hábitos</b>.</p>;
}

// ---------- Sincronización ----------
function SyncSection() {
  const sync = useSync();
  const current = getSettings();
  const [form, setForm] = useState<SyncSettings>(current ?? { owner: '', repo: 'habitos-datos', path: 'habitos.json', token: '' });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const set = (k: keyof SyncSettings) => (e: Event) => setForm({ ...form, [k]: (e.target as HTMLInputElement).value.trim() });

  const connect = async (e: Event) => {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const s = { ...form, path: form.path || 'habitos.json' };
      const name = await testConnection(s);
      saveSettings(s);
      await syncNow();
      setMsg({ ok: true, text: `Conectado a ${name}. Tus datos se guardan allí con cada cambio.` });
    } catch (err: any) {
      setMsg({ ok: false, text: err?.message || String(err) });
    } finally { setBusy(false); }
  };
  const last = sync.last ? new Date(sync.last).toLocaleString('es-ES', { dateStyle: 'short', timeStyle: 'short' }) : null;

  return (
    <section class="card" id="sync">
      <h2 class="h2">SINCRONIZACIÓN</h2>
      {current ? (
        <>
          <div class={`status ${sync.status === 'error' ? 'error' : sync.status === 'ok' ? 'ok' : ''}`}>
            {syncText(sync)}{last ? ` · última vez ${last}` : ''}
            {sync.error ? <><br />{sync.error}</> : null}
            <br /><span style={{ color: 'var(--muted)' }}>Repositorio: {current.owner}/{current.repo} · {current.path}</span>
          </div>
          <div class="btn-row">
            <button class="btn primary" disabled={sync.status === 'syncing'} onClick={() => syncNow()}>Sincronizar ahora</button>
            <button class="btn ghost" onClick={async () => { if (await ask({ title: '¿Desconectar este dispositivo?', body: 'Dejará de sincronizarse con GitHub. Tus datos siguen en este dispositivo y en el repositorio.', ok: 'Desconectar' })) { saveSettings(null); setForm({ ...form, token: '' }); toast('Dispositivo desconectado de GitHub'); } }}>Desconectar</button>
          </div>
        </>
      ) : (
        <p class="hint">Guarda tus datos en un repositorio <b>privado</b> de GitHub para tenerlos en el móvil y en el PC, con historial de cada cambio.</p>
      )}
      <details class="box" open={!current}>
        <summary>{current ? 'Cambiar conexión' : 'Cómo conectarlo (5 minutos, una vez por dispositivo)'}</summary>
        <div class="inside">
          <ol class="steps">
            <li>En GitHub, crea un repositorio <b>privado</b> llamado <code>habitos-datos</code> (puede estar vacío).</li>
            <li>Ve a <a href="https://github.com/settings/personal-access-tokens/new" target="_blank" rel="noopener">Settings → Developer settings → Fine-grained tokens → Generate new token</a>.</li>
            <li>En <b>Repository access</b> elige <b>Only select repositories</b> y marca solo <code>habitos-datos</code>.</li>
            <li>En <b>Permissions → Repository permissions</b>, pon <b>Contents</b> en <b>Read and write</b>. Caducidad: la más larga que te deje (o sin caducidad).</li>
            <li>Copia el token y pégalo aquí. Solo se guarda en este dispositivo. Si pierdes el móvil, bórralo en GitHub y listo.</li>
          </ol>
          <form style={{ display: 'flex', flexDirection: 'column', gap: '10px' }} onSubmit={connect}>
            <div class="grid2">
              <label class="lbl">Tu usuario de GitHub<input class="field" autoCapitalize="off" autoCorrect="off" spellcheck={false} required value={form.owner} onInput={set('owner')} /></label>
              <label class="lbl">Repositorio<input class="field" autoCapitalize="off" autoCorrect="off" spellcheck={false} required value={form.repo} onInput={set('repo')} /></label>
            </div>
            <label class="lbl">Token<input class="field" type="password" autoComplete="off" required placeholder="github_pat_…" value={form.token} onInput={set('token')} /></label>
            <label class="lbl">Archivo<input class="field" autoCapitalize="off" spellcheck={false} value={form.path} onInput={set('path')} /></label>
            <button class="btn primary" type="submit" disabled={busy}>{busy ? 'Comprobando…' : 'Conectar y sincronizar'}</button>
          </form>
        </div>
      </details>
      {msg ? <div class={`status ${msg.ok ? 'ok' : 'error'}`}>{msg.text}</div> : null}
    </section>
  );
}

// ---------- Copias ----------
function download(name: string, text: string, type: string) {
  const blob = new Blob([text], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = name;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function toCSV(d: Data) {
  const c = d.config;
  const hs = c.habits;
  const q = (v: unknown) => { const s = v == null ? '' : String(v); return /[;"\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s; };
  const head = ['fecha', 'nota_dia', ...hs.map((h) => h.label), 'aerobico_min', 'actividades', 'peso_kg', 'tension', 'misiones_cumplidas', 'misiones', 'nota'];
  const rows = Object.keys(d.days).sort().map((k) => {
    const day = d.days[k];
    const opt = (h: Habit) => { const e = day.h[h.id]; return e ? `${entryLabel(h, e)} (${e.p})` : ''; };
    return [k, dayScore(day, c), ...hs.map(opt), day.h.aer?.v ?? '', (day.acts ?? []).join(', '), day.weight != null ? String(day.weight).replace('.', ',') : '',
      day.bp ? `${day.bp.s}/${day.bp.d}` : '', (day.goals ?? []).filter((g) => g.done).length, (day.goals ?? []).map((g) => (g.done ? '[x] ' : '[ ] ') + g.text).join(' | '), day.note ?? ''].map(q).join(';');
  });
  return '\uFEFF' + [head.map(q).join(';'), ...rows].join('\n');
}

function Backup() {
  const stamp = todayKey();
  const json = () => serialize(getData());
  const canShare = typeof navigator.share === 'function' && typeof File !== 'undefined' && (navigator as any).canShare?.({ files: [new File(['x'], 'x.json', { type: 'application/json' })] });
  const share = async () => {
    try {
      await navigator.share({ files: [new File([json()], `habitos-${stamp}.json`, { type: 'application/json' })], title: 'Copia de Hábitos' } as any);
    } catch { /* cancelado */ }
  };
  const onImport = async (e: Event) => {
    const input = e.target as HTMLInputElement;
    const f = input.files?.[0];
    input.value = '';
    if (!f) return;
    try {
      const imported = parse(await f.text());
      const n = Object.keys(imported.days).length;
      if (!(await ask({ title: `¿Importar ${n} ${n === 1 ? 'día' : 'días'}?`, body: 'Se fusionarán con tus datos actuales. Si un día está en los dos sitios, se queda la versión modificada más recientemente.', ok: 'Importar' }))) return;
      setData(mergeData(getData(), imported), { local: true });
      toast(`Copia importada: ${n} días`);
    } catch (err: any) {
      await ask({ title: 'No se pudo importar', body: `El archivo no parece una copia válida de Hábitos (${err?.message || err}).`, ok: 'Entendido', cancel: null });
    }
  };
  return (
    <section class="card">
      <h2 class="h2">COPIAS DE SEGURIDAD</h2>
      <p class="hint">Si sincronizas con GitHub ya tienes copia automática con historial. Además puedes descargar tus datos cuando quieras.</p>
      <div class="btn-row">
        <button class="btn" onClick={() => download(`habitos-${stamp}.json`, json(), 'application/json')}>Descargar copia (JSON)</button>
        <button class="btn" onClick={() => download(`habitos-${stamp}.csv`, toCSV(getData()), 'text/csv;charset=utf-8')}>Exportar a Excel (CSV)</button>
        {canShare ? <button class="btn" onClick={share}>Guardar en la nube…</button> : null}
        <label class="btn ghost" style={{ display: 'inline-flex', alignItems: 'center' }}>
          Importar copia<input type="file" accept="application/json,.json" style={{ display: 'none' }} onChange={onImport} />
        </label>
      </div>
    </section>
  );
}

// ---------- Objetivos semanales ----------
function WeeklyGoals() {
  const data = useData();
  const c = data.config;
  const habits = activeHabits(c);
  const upd = (id: string, patch: Partial<{ habit: string; minPts: number; times: number }>) =>
    updateConfig((cc) => { cc.weeklyGoals = cc.weeklyGoals.map((g) => (g.id === id ? { ...g, ...patch } : g)); });
  return (
    <section class="card">
      <h2 class="h2">OBJETIVOS SEMANALES</h2>
      <p class="hint">Cuántos días por semana quieres llegar a cierto nivel en un hábito.</p>
      {c.weeklyGoals.map((g) => {
        const h = c.habits.find((x) => x.id === g.habit);
        const opts = h ? [...h.options].sort((a, b) => a.pts - b.pts) : [];
        return (
          <details class="box" key={g.id}>
            <summary>{h ? `${goalLabel(h, g.minPts)} · ${g.times}/sem` : 'Hábito eliminado'}</summary>
            <div class="inside">
              <label class="lbl">Hábito
                <select class="field" value={g.habit} onChange={(e) => { const id = (e.target as HTMLSelectElement).value; const nh = c.habits.find((x) => x.id === id); upd(g.id, { habit: id, minPts: nh ? maxPts(nh) : 10 }); }}>
                  {(habits.some((x) => x.id === g.habit) || !h ? habits : [h, ...habits]).map((x) => <option key={x.id} value={x.id}>{x.label}{x.active ? '' : ' (oculto)'}</option>)}
                </select>
              </label>
              <label class="lbl">Como mínimo
                <select class="field" value={String(g.minPts)} onChange={(e) => upd(g.id, { minPts: Number((e.target as HTMLSelectElement).value) })}>
                  {opts.map((o) => <option key={o.id} value={String(o.pts)}>{o.label} ({o.pts} pts)</option>)}
                </select>
              </label>
              <label class="lbl">Días por semana
                <select class="field" value={String(g.times)} onChange={(e) => upd(g.id, { times: Number((e.target as HTMLSelectElement).value) })}>
                  {[1, 2, 3, 4, 5, 6, 7].map((n) => <option key={n} value={String(n)}>{n}</option>)}
                </select>
              </label>
              <button class="btn danger small" onClick={() => updateConfig((cc) => { cc.weeklyGoals = cc.weeklyGoals.filter((x) => x.id !== g.id); })}>Quitar objetivo</button>
            </div>
          </details>
        );
      })}
      <button class="btn ghost" onClick={() => {
        const h = habits[0];
        if (!h) return;
        updateConfig((cc) => { cc.weeklyGoals.push({ id: newId('wg'), habit: h.id, minPts: maxPts(h), times: 3 }); });
      }}>+ Añadir objetivo semanal</button>
    </section>
  );
}

// ---------- Hábitos ----------
function HabitsEditor() {
  const data = useData();
  const c = data.config;
  const [newName, setNewName] = useState('');
  const [newGroup, setNewGroup] = useState<GroupId>('mente');
  const upd = (id: string, fn: (h: Habit) => void) => updateConfig((cc) => { const h = cc.habits.find((x) => x.id === id); if (h) fn(h); });
  const move = (id: string, dir: -1 | 1) => updateConfig((cc) => {
    const i = cc.habits.findIndex((x) => x.id === id);
    const j = i + dir;
    if (i < 0 || j < 0 || j >= cc.habits.length) return;
    [cc.habits[i], cc.habits[j]] = [cc.habits[j], cc.habits[i]];
  });

  return (
    <section class="card">
      <h2 class="h2">HÁBITOS</h2>
      <p class="hint">Activa, renombra o cambia las opciones y sus puntos. Los días ya guardados conservan los puntos que tenían.</p>
      {c.habits.map((h, i) => (
        <details class="box" key={h.id}>
          <summary><span style={{ color: h.active ? 'var(--text)' : 'var(--muted)' }}>{h.label}{h.active ? '' : ' (oculto)'}</span></summary>
          <div class="inside">
            <div class="toggle"><span>Activo</span><Switch on={h.active} label={`Activar ${h.label}`} onChange={(v) => upd(h.id, (x) => { x.active = v; })} /></div>
            <div class="toggle"><span>Plus: sus puntos se suman a la nota como extra y no resta si no lo haces (como el sol)</span><Switch on={!!h.bonus} label={`Plus en ${h.label}`} onChange={(v) => upd(h.id, (x) => { if (v) x.bonus = true; else delete x.bonus; })} /></div>
            <div class="toggle"><span>Se pueden marcar varias opciones (suman puntos)</span><Switch on={!!h.multi} label={`Selección múltiple en ${h.label}`} onChange={(v) => upd(h.id, (x) => { if (v) x.multi = true; else delete x.multi; })} /></div>
            <label class="lbl">Nombre<input class="field" value={h.label} onChange={(e) => upd(h.id, (x) => { x.label = (e.target as HTMLInputElement).value || x.label; })} /></label>
            <label class="lbl">Sección
              <select class="field" value={h.group} onChange={(e) => upd(h.id, (x) => { x.group = (e.target as HTMLSelectElement).value as GroupId; })}>
                {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
              </select>
            </label>
            <span class="sub">{h.bonus ? 'Opciones (texto y puntos extra que suma a la nota)' : h.multi ? 'Opciones (texto y puntos; se suman las marcadas)' : 'Opciones (texto y puntos de 0 a 10)'}</span>
            {h.options.map((o) => (
              <div class="optrow" key={o.id}>
                <input class="field" aria-label="Texto de la opción" value={o.label} onChange={(e) => upd(h.id, (x) => { const y = x.options.find((z) => z.id === o.id); if (y) y.label = (e.target as HTMLInputElement).value || y.label; })} />
                <input class="field" aria-label="Puntos" inputMode="numeric" value={String(o.pts)} onChange={(e) => { const n = Math.max(0, Math.min(10, Math.round(Number((e.target as HTMLInputElement).value) || 0))); upd(h.id, (x) => { const y = x.options.find((z) => z.id === o.id); if (y) y.pts = n; }); }} />
                <button class="btn ghost small" aria-label={`Quitar opción ${o.label}`} disabled={h.options.length <= 2} onClick={() => upd(h.id, (x) => { x.options = x.options.filter((z) => z.id !== o.id); })}>×</button>
              </div>
            ))}
            <div class="btn-row">
              <button class="btn ghost small" onClick={() => upd(h.id, (x) => { x.options.push({ id: newId('o'), label: 'Nueva', pts: 5 }); })}>+ Opción</button>
              <button class="btn ghost small" disabled={i === 0} onClick={() => move(h.id, -1)}>Subir</button>
              <button class="btn ghost small" disabled={i === c.habits.length - 1} onClick={() => move(h.id, 1)}>Bajar</button>
              {!h.builtin ? <button class="btn danger small" onClick={async () => {
                if (!(await ask({ title: `¿Eliminar «${h.label}»?`, body: 'Desaparece de la lista y de sus objetivos semanales. Los días pasados conservan lo que registraste. Si solo quieres dejar de verlo, desactívalo.', ok: 'Eliminar', danger: true }))) return;
                updateConfig((cc) => { cc.habits = cc.habits.filter((x) => x.id !== h.id); cc.weeklyGoals = cc.weeklyGoals.filter((g) => g.habit !== h.id); });
                toast(`«${h.label}» eliminado`);
              }}>Eliminar</button> : null}
            </div>
          </div>
        </details>
      ))}
      <form class="addrow" onSubmit={(e) => {
        e.preventDefault();
        const name = newName.trim();
        if (!name) return;
        updateConfig((cc) => { cc.habits.push({ id: newId('h'), label: name, group: newGroup, active: true, options: [{ id: 'no', label: 'No', pts: 1 }, { id: 'si', label: 'Sí', pts: 10 }] }); });
        setNewName('');
        toast(`Hábito «${name}» añadido (Sí/No). Puedes cambiar sus opciones aquí.`);
      }}>
        <input class="field" placeholder="Nuevo hábito…" aria-label="Nuevo hábito" value={newName} onInput={(e) => setNewName((e.target as HTMLInputElement).value)} />
        <select class="field" style={{ flex: '0 0 120px' }} aria-label="Sección" value={newGroup} onChange={(e) => setNewGroup((e.target as HTMLSelectElement).value as GroupId)}>
          {GROUPS.map((g) => <option key={g.id} value={g.id}>{g.label}</option>)}
        </select>
        <button class="btn" type="submit">Añadir</button>
      </form>
    </section>
  );
}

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

function Preferences() {
  const data = useData();
  const c = data.config;
  return (
    <section class="card">
      <h2 class="h2">PREFERENCIAS</h2>
      <label class="lbl">Tu nombre (sale en la cabecera)
        <input class="field" maxLength={24} placeholder="Por ejemplo, Julián" defaultValue={c.name ?? ''}
          onChange={(e) => { const v = (e.target as HTMLInputElement).value.trim(); updateConfig((cc) => { if (v) cc.name = v.slice(0, 24); else delete cc.name; }); }} />
      </label>
      <label class="lbl">Peso objetivo (kg)
        <input class="field" inputMode="decimal" placeholder="Sin objetivo" defaultValue={c.weightGoal != null ? String(c.weightGoal).replace('.', ',') : ''}
          onChange={(e) => { const v = parseFloat((e.target as HTMLInputElement).value.replace(',', '.')); updateConfig((cc) => { if (Number.isFinite(v) && v > 0) cc.weightGoal = v; else delete cc.weightGoal; }); }} />
      </label>
      <label class="lbl">Nota mínima para que un día cuente en la racha
        <select class="field" value={String(c.threshold)} onChange={(e) => updateConfig((cc) => { cc.threshold = Number((e.target as HTMLSelectElement).value); })}>
          {[40, 50, 60, 70, 80].map((n) => <option key={n} value={String(n)}>{n} puntos{n === 60 ? ' (recomendado)' : ''}</option>)}
        </select>
      </label>
    </section>
  );
}

export function Settings() {
  return (
    <div class="app">
      <Header title="AJUSTES" onSync={() => document.getElementById('sync')?.scrollIntoView({ behavior: 'smooth', block: 'start' })} />
      <SyncSection />
      <section class="card">
        <h2 class="h2">INSTALAR LA APP</h2>
        <Install />
      </section>
      <Backup />
      <WeeklyGoals />
      <HabitsEditor />
      <Activities />
      <Preferences />
      <section class="card">
        <h2 class="h2">ZONA DE PELIGRO</h2>
        <p class="hint">Borra los datos guardados en este dispositivo. Si sincronizas con GitHub, se volverán a descargar al conectar.</p>
        <button class="btn danger" onClick={async () => {
          if (!(await ask({ title: '¿Borrar los datos de este dispositivo?', body: 'Se borran todos tus registros y ajustes de este dispositivo y se desconecta la sincronización. Si no tienes copia ni sincronización, se pierden para siempre.', ok: 'Borrar todo', danger: true }))) return;
          saveSettings(null); await wipeLocal(); toast('Datos de este dispositivo borrados');
        }}>Borrar datos de este dispositivo</button>
      </section>
      <p class="hint" style={{ textAlign: 'center', fontSize: '12px', color: 'var(--muted)' }}>Hábitos · versión {__APP_VERSION__}</p>
    </div>
  );
}

declare const __APP_VERSION__: string;
