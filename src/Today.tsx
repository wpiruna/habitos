import { useEffect, useRef, useState } from 'preact/hooks';
import {
  GROUPS, AEROBIC_ID, activeHabits, dayScore, filledCount, rankFor, todayKey, addDays, weekStart, longDate,
  DAY_LETTERS, isoWeek, Habit, Option, newId, isPicked, toggleOption,
} from './model';
import { useData, updateDay, remoteGen } from './store';
import { streaks, isDone } from './stats';
import { syncNow, getSettings } from './sync';
import { Header, IconFlame, toast } from './ui';

const C = 2 * Math.PI * 94;

function relDay(k: string, today: string) {
  if (k === today) return 'Hoy';
  if (k === addDays(today, -1)) return 'Ayer';
  if (k === addDays(today, -2)) return 'Anteayer';
  return '';
}

export function Today({ dateKey, setDateKey, goSettings }: { dateKey: string; setDateKey: (k: string) => void; goSettings: () => void }) {
  const data = useData();
  const c = data.config;
  const today = todayKey();
  const day = data.days[dateKey];
  const score = dayScore(day, c);
  const { rank, next, pct, index } = rankFor(score);
  const st = streaks(data, today);
  const habits = activeHabits(c);
  const filled = filledCount(day, c);
  const [celebrate, setCelebrate] = useState(false);

  // Destello del aura al subir de rango
  const heroRef = useRef<HTMLDivElement>(null);
  const prev = useRef({ dateKey, index });
  useEffect(() => {
    if (prev.current.dateKey === dateKey && index > prev.current.index && heroRef.current) {
      const el = heroRef.current;
      el.classList.remove('flash');
      void el.offsetWidth;
      el.classList.add('flash');
      if (navigator.vibrate) navigator.vibrate(30);
    }
    prev.current = { dateKey, index };
  }, [dateKey, index]);

  // Deslizar para cambiar de día
  const touch = useRef<{ x: number; y: number } | null>(null);
  const onTouchStart = (e: TouchEvent) => { const t = e.touches[0]; touch.current = { x: t.clientX, y: t.clientY }; };
  const onTouchEnd = (e: TouchEvent) => {
    if (!touch.current) return;
    const t = e.changedTouches[0];
    const dx = t.clientX - touch.current.x;
    const dy = t.clientY - touch.current.y;
    touch.current = null;
    if (Math.abs(dx) > 70 && Math.abs(dx) > Math.abs(dy) * 2) {
      if (dx > 0) setDateKey(addDays(dateKey, -1));
      else if (dateKey < today) setDateKey(addDays(dateKey, 1));
    }
  };

  const pick = (h: Habit, o: Option) => updateDay(dateKey, (d) => {
    const next = toggleOption(h, d.h[h.id], o);
    if (next) d.h[h.id] = next; else delete d.h[h.id];
  });
  const toggleAct = (a: string) => updateDay(dateKey, (d) => {
    const s = new Set(d.acts ?? []);
    s.has(a) ? s.delete(a) : s.add(a);
    d.acts = [...s];
  });

  // Semana
  const ws = weekStart(dateKey);
  const week = DAY_LETTERS.map((l, i) => {
    const k = addDays(ws, i);
    const s = dayScore(data.days[k], c);
    return { k, l, s, future: k > today, done: isDone(data.days[k], c) };
  });
  const past = week.filter((w) => !w.future && data.days[w.k]);
  const avg = past.length ? Math.round(past.reduce((a, w) => a + w.s, 0) / past.length) : 0;

  const save = () => {
    setCelebrate(true);
    if (navigator.vibrate) navigator.vibrate([20, 40, 60]);
    if (getSettings()) syncNow();
  };

  const rel = relDay(dateKey, today);
  const inputsKey = `${dateKey}:${remoteGen}`;

  return (
    <div class="app" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <Header title="HÁBITOS" onSync={goSettings} right={
        <div class="streak" title="Días seguidos llegando a tu nota mínima">
          <IconFlame /><b>{st.current}</b><span>{st.current === 1 ? 'día de racha' : 'días de racha'}</span>
        </div>
      } />

      <div class="datebar">
        <button class="navbtn" aria-label="Día anterior" onClick={() => setDateKey(addDays(dateKey, -1))}>‹</button>
        <div class="when">
          <strong>{rel ? `${rel} · ` : ''}{longDate(dateKey)}</strong>
          {dateKey !== today ? <small>Toca para elegir otro día</small> : <small>Desliza o toca para cambiar de día</small>}
          <input type="date" aria-label="Elegir día" value={dateKey} max={today} onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (v && v <= today) setDateKey(v); }} />
        </div>
        <button class="navbtn" aria-label="Día siguiente" disabled={dateKey >= today} onClick={() => setDateKey(addDays(dateKey, 1))}>›</button>
      </div>

      <div class="hero" ref={heroRef}>
        <div class="burst" />
        <div class="aura" style={{ background: rank.color }} />
        <svg class="ring" width="224" height="224" viewBox="0 0 224 224" aria-hidden="true">
          <circle cx="112" cy="112" r="94" fill="#0A0E1F" stroke="#24305A" stroke-width="12" />
          <circle class="prog" cx="112" cy="112" r="94" fill="none" stroke={rank.color} stroke-width="12" stroke-linecap="round"
            stroke-dasharray={`${(score / 100) * C} ${C}`} transform="rotate(-90 112 112)" />
        </svg>
        <div class="center" role="img" aria-label={`Nivel de poder ${score * 100}, rango ${rank.name}`}>
          <div class="label">NIVEL DE PODER</div>
          <div class="power">{score * 100}</div>
          <div class="rank" style={{ color: rank.color }}>RANGO {rank.name}</div>
        </div>
        <div class="filled">{filled} de {habits.length} hábitos marcados</div>
      </div>

      <div class="rankbar">
        <div class="row"><span>{next ? `Faltan ${next.min - score} puntos para ${next.name}` : '¡Rango máximo alcanzado!'}</span><b>{score}/100</b></div>
        <div class="track"><div style={{ width: `${Math.round(pct * 100)}%`, background: rank.color }} /></div>
      </div>

      <section class="card">
        <div class="card-head">
          <h2 class="h2 white">ARCO DE ENTRENAMIENTO</h2>
          <div class="sub">Semana {isoWeek(dateKey)} · media <b>{avg}</b></div>
        </div>
        <div class="week">
          {week.map((w) => (
            <button key={w.k} class={`${w.k === dateKey ? 'sel' : ''} ${w.future ? 'future' : ''}`} disabled={w.future}
              aria-label={`${longDate(w.k)}: ${w.s} puntos`} onClick={() => setDateKey(w.k)}>
              {!w.future && data.days[w.k] ? <span class="num">{w.s}</span> : null}
              <div class={`bar ${w.done ? 'done' : ''}`} style={{ height: `${w.future ? 6 : Math.max(6, Math.round(w.s * 0.62))}px` }} />
              <span class="d">{w.l}</span>
            </button>
          ))}
        </div>
      </section>

      {GROUPS.map((g) => {
        const hs = habits.filter((h) => h.group === g.id);
        if (!hs.length) return null;
        return (
          <section class="card" key={g.id}>
            <h2 class="h2">{g.label}</h2>
            {hs.map((h) => {
              const e = day?.h[h.id];
              return (
                <div class="habit" key={h.id}>
                  <div class="habit-head">
                    <span id={`lbl-${h.id}`}>{h.label}</span>
                    <span class={`pts ${e ? '' : 'none'}`}>{e ? `+${e.p}` : '—'}</span>
                  </div>
                  {h.hint ? <span class="habit-hint">{h.hint}</span> : null}
                  <div class="opts" role="group" aria-labelledby={`lbl-${h.id}`}>
                    {h.options.map((o) => (
                      <button key={o.id} class={`chip ${isPicked(h, e, o.id) ? 'on' : ''}`} aria-pressed={isPicked(h, e, o.id)} onClick={() => pick(h, o)}>{o.label}</button>
                    ))}
                  </div>
                  {h.id === AEROBIC_ID && c.activities.length ? (
                    <div class="habit" style={{ marginTop: '6px' }}>
                      <span class="sub" style={{ fontSize: '13px', color: 'var(--soft)' }}>Qué has hecho (puedes marcar varios)</span>
                      <div class="chips-free">
                        {c.activities.map((a) => {
                          const on = !!day?.acts?.includes(a);
                          return <button key={a} class={`chip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleAct(a)}>{a}</button>;
                        })}
                      </div>
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>
        );
      })}

      <Measures key={inputsKey} dateKey={dateKey} />
      <Missions key={`m-${inputsKey}`} dateKey={dateKey} />

      <button class="big-save" onClick={save}>¡GUARDAR ENTRENAMIENTO!</button>
      <p class="hint" style={{ textAlign: 'center', marginTop: '-8px', fontSize: '12px', color: 'var(--muted)' }}>
        Todo se guarda solo al tocarlo. Este botón celebra el día{getSettings() ? ' y sincroniza al momento' : ''}.
      </p>

      {celebrate ? <Celebration score={score} color={rank.color} rank={rank.name} streak={st.current} onClose={() => setCelebrate(false)} /> : null}
    </div>
  );
}

function parseNum(s: string): number | undefined {
  const n = parseFloat(s.replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
}

function useDebounced(fn: () => void, ms = 500) {
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => () => { if (t.current) { clearTimeout(t.current); f.current(); } }, []);
  return () => { clearTimeout(t.current); t.current = setTimeout(() => { t.current = undefined; f.current(); }, ms); };
}

function Measures({ dateKey }: { dateKey: string }) {
  const data = useData();
  const d = data.days[dateKey];
  const [w, setW] = useState(d?.weight != null ? String(d.weight).replace('.', ',') : '');
  const [s, setS] = useState(d?.bp ? String(d.bp.s) : '');
  const [di, setDi] = useState(d?.bp ? String(d.bp.d) : '');
  const commitW = useDebounced(() => {
    const v = parseNum(w);
    if (v === getWeight()) return;
    updateDay(dateKey, (x) => { if (v == null) delete x.weight; else x.weight = Math.round(v * 10) / 10; });
  });
  const getWeight = () => data.days[dateKey]?.weight;
  const commitBp = useDebounced(() => {
    const a = parseNum(s), b = parseNum(di);
    const cur = data.days[dateKey]?.bp;
    if (a && b) { if (cur?.s === a && cur?.d === b) return; updateDay(dateKey, (x) => { x.bp = { s: Math.round(a), d: Math.round(b) }; }); }
    else if (!s && !di && cur) updateDay(dateKey, (x) => { delete x.bp; });
  });
  return (
    <section class="card">
      <h2 class="h2">MEDIDAS <span style={{ fontFamily: 'var(--body)', fontSize: '12px', letterSpacing: 0, color: 'var(--muted)', textTransform: 'none' }}>opcional</span></h2>
      <div class="grid2">
        <label class="lbl">Peso (kg)
          <input class="field" inputMode="decimal" placeholder="78,4" value={w} onInput={(e) => { setW((e.target as HTMLInputElement).value); commitW(); }} />
        </label>
        <div class="lbl">
          <span id="bp-lbl">Tensión</span>
          <div class="bp" role="group" aria-labelledby="bp-lbl">
            <input class="field" inputMode="numeric" placeholder="120" aria-label="Sistólica" value={s} onInput={(e) => { setS((e.target as HTMLInputElement).value); commitBp(); }} />
            <span style={{ color: 'var(--muted)' }}>/</span>
            <input class="field" inputMode="numeric" placeholder="80" aria-label="Diastólica" value={di} onInput={(e) => { setDi((e.target as HTMLInputElement).value); commitBp(); }} />
          </div>
        </div>
      </div>
    </section>
  );
}

function Missions({ dateKey }: { dateKey: string }) {
  const data = useData();
  const d = data.days[dateKey];
  const goals = d?.goals ?? [];
  const [text, setText] = useState('');
  const [note, setNote] = useState(d?.note ?? '');
  const commitNote = useDebounced(() => {
    if ((data.days[dateKey]?.note ?? '') === note) return;
    updateDay(dateKey, (x) => { if (note.trim()) x.note = note; else delete x.note; });
  }, 700);

  const prevKey = addDays(dateKey, -1);
  const pending = (data.days[prevKey]?.goals ?? []).filter((g) => !g.done && !goals.some((x) => x.text === g.text));

  const add = (e: Event) => {
    e.preventDefault();
    const t = text.trim();
    if (!t) return;
    updateDay(dateKey, (x) => { x.goals = [...(x.goals ?? []), { id: newId('g'), text: t, done: false }]; });
    setText('');
  };
  const toggle = (id: string) => updateDay(dateKey, (x) => {
    x.goals = (x.goals ?? []).map((g) => (g.id === id ? { ...g, done: !g.done } : g));
    const g = x.goals.find((y) => y.id === id);
    if (g?.done) toast('¡Misión cumplida!');
  });
  const remove = (id: string) => updateDay(dateKey, (x) => { x.goals = (x.goals ?? []).filter((g) => g.id !== id); });
  const bring = () => updateDay(dateKey, (x) => {
    x.goals = [...(x.goals ?? []), ...pending.map((g) => ({ id: newId('g'), text: g.text, done: false }))];
  });

  const done = goals.filter((g) => g.done).length;
  return (
    <section class="card" style={{ gap: '10px' }}>
      <div class="card-head">
        <h2 class="h2">MISIONES DEL DÍA</h2>
        <span class="sub" style={{ fontSize: '13px' }}>{goals.length ? `${done}/${goals.length}` : ''}</span>
      </div>
      {goals.map((g) => (
        <div class={`goal ${g.done ? 'done' : ''}`} key={g.id}>
          <button class="check" aria-pressed={g.done} onClick={() => toggle(g.id)}>
            <span class="box">{g.done ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#04131D" stroke-width="4" aria-hidden="true"><path d="m4 12 5 5L20 6" /></svg> : null}</span>
            {g.text}
          </button>
          <button class="del" aria-label={`Borrar misión ${g.text}`} onClick={() => remove(g.id)}>×</button>
        </div>
      ))}
      {!goals.length ? <p class="hint">Ponte 1 a 3 objetivos concretos para hoy.</p> : null}
      {pending.length ? <button class="btn ghost small" onClick={bring}>Traer {pending.length} pendiente{pending.length > 1 ? 's' : ''} de ayer</button> : null}
      <form class="addrow" onSubmit={add}>
        <input class="field" placeholder="Nueva misión…" aria-label="Nueva misión" value={text} onInput={(e) => setText((e.target as HTMLInputElement).value)} />
        <button class="btn" type="submit">Añadir</button>
      </form>
      <label class="lbl" style={{ marginTop: '6px' }}>Nota del día
        <textarea class="field" rows={2} placeholder="¿Cómo ha ido el entrenamiento de hoy?" value={note}
          onInput={(e) => { setNote((e.target as HTMLTextAreaElement).value); commitNote(); }} />
      </label>
    </section>
  );
}

function Celebration({ score, color, rank, streak, onClose }: { score: number; color: string; rank: string; streak: number; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3200); return () => clearTimeout(t); }, []);
  return (
    <div class="celebrate" onClick={onClose} role="dialog" aria-label="Entrenamiento guardado">
      <div class="burst" />
      <div class="aura" style={{ background: color }} />
      <div class="box">
        <div class="t">¡ENTRENAMIENTO GUARDADO!</div>
        <div class="p">{score * 100}</div>
        <div class="r" style={{ color }}>RANGO {rank}</div>
        <div class="s">{streak > 0 ? `Racha de ${streak} ${streak === 1 ? 'día' : 'días'}. ¡Sigue así!` : 'Hoy empieza tu racha.'}</div>
      </div>
    </div>
  );
}
