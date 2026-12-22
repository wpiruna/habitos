import { useRef, useState } from 'preact/hooks';
import { newId, keyOf, todayKey, diffDays } from '../core/model';
import { useData, updateTodos } from '../core/store';
import { Todo, splitTodos, DONE_DAYS, DAY_MS } from '../core/todos';
import { Header, toast } from '../core/ui';
import { Paquita } from './art';

const MAX = 200;

/** «Hecha ayer · desaparece en 13 días» */
function doneText(at: number) {
  const ago = diffDays(keyOf(new Date(at)), todayKey());
  const left = Math.max(1, Math.ceil((at + DONE_DAYS * DAY_MS - Date.now()) / DAY_MS));
  return `Hecha ${ago <= 0 ? 'hoy' : ago === 1 ? 'ayer' : `hace ${ago} días`} · desaparece en ${left} ${left === 1 ? 'día' : 'días'}`;
}

function Row({ t }: { t: Todo }) {
  const [editing, setEditing] = useState(false);
  const change = (fn: (x: Todo) => void) => updateTodos((l) => { const x = l.find((y) => y.id === t.id); if (x) { fn(x); x.u = Date.now(); } });
  const check = () => {
    if (!t.done && navigator.vibrate) navigator.vibrate(20);
    change((x) => { if (x.done) delete x.done; else x.done = Date.now(); });
  };
  const remove = () => {
    const before = { ...t };
    change((x) => { x.del = true; x.text = ''; delete x.done; });
    toast('Tarea quitada', { action: { label: 'Deshacer', run: () => updateTodos((l) => {
      const i = l.findIndex((y) => y.id === before.id);
      const back = { ...before, u: Date.now() };
      if (i < 0) l.push(back); else l[i] = back;
    }) } });
  };
  const rename = (v: string) => {
    setEditing(false);
    const text = v.trim();
    if (text && text !== t.text) change((x) => { x.text = text; });
  };
  return (
    <li class={`todo ${t.done ? 'done' : ''}`}>
      <button class="tcheck" role="checkbox" aria-checked={!!t.done} aria-label={t.done ? `Volver a pendientes: ${t.text}` : `Marcar como hecha: ${t.text}`} onClick={check}>
        <span class={`ring ${t.done ? 'on' : ''}`}>
          {t.done ? <svg width="14" height="14" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg> : null}
        </span>
      </button>
      {editing ? (
        <input class="field" aria-label="Nombre de la tarea" maxLength={MAX} defaultValue={t.text} ref={(el) => { if (el && document.activeElement !== el) el.focus(); }}
          onBlur={(e) => rename((e.target as HTMLInputElement).value)}
          onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); if (e.key === 'Escape') setEditing(false); }} />
      ) : t.done ? (
        <span class="ttext"><s>{t.text}</s><small>{doneText(t.done)}</small></span>
      ) : (
        <button class="ttext" title="Cambiar el nombre" onClick={() => setEditing(true)}>{t.text}</button>
      )}
      <button class="tdel" aria-label={`Quitar: ${t.text}`} onClick={remove}>
        <svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" /></svg>
      </button>
    </li>
  );
}

export function Todos({ goSettings }: { goSettings: () => void }) {
  const data = useData();
  const { pending, done } = splitTodos(data.todos);
  const [text, setText] = useState('');
  const input = useRef<HTMLInputElement>(null);

  const add = (e: Event) => {
    e.preventDefault();
    const v = text.trim();
    input.current?.focus();
    if (!v) return;
    const now = Date.now();
    updateTodos((l) => { l.push({ id: newId('t'), text: v, c: now, u: now }); });
    setText('');
  };

  return (
    <div class="app">
      <Header title="Pendientes" onSync={goSettings} />

      <section class="card" aria-labelledby="pend-t">
        <form class="addrow" onSubmit={add}>
          <input ref={input} class="field" placeholder="¿Qué tienes por hacer?" aria-label="Nueva tarea" maxLength={MAX} enterkeyhint="done" value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} />
          <button class="btn primary" type="submit">Añadir</button>
        </form>
        <div class="card-head"><h2 class="h2" id="pend-t">Por hacer</h2><span class="sub" aria-live="polite">{pending.length ? <><b>{pending.length}</b> {pending.length === 1 ? 'pendiente' : 'pendientes'}</> : null}</span></div>
        {pending.length ? <ul class="todos">{pending.map((t) => <Row key={t.id} t={t} />)}</ul> : (
          <div class="todo-empty">
            <Paquita size={92} sleepy />
            <p>{done.length ? '¡Todo hecho! Paquita ya puede echarse la siesta.' : 'No tienes nada pendiente. Paquita aprovecha para echarse la siesta.'}</p>
          </div>
        )}
        {pending.length ? <p class="hint">Toca el nombre de una tarea para cambiarlo.</p> : null}
      </section>

      {done.length ? (
        <section class="card" aria-labelledby="done-t">
          <div class="card-head"><h2 class="h2" id="done-t">Hechas</h2><span class="sub"><b>{done.length}</b></span></div>
          <ul class="todos">{done.map((t) => <Row key={t.id} t={t} />)}</ul>
          <p class="hint">Se quedan aquí dos semanas y luego desaparecen solas.</p>
        </section>
      ) : null}
    </div>
  );
}
