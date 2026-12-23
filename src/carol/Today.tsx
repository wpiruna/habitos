import { useEffect, useRef, useState } from 'preact/hooks';
import {
  activeHabits, filledCount, todayKey, addDays, dateOf, longDate, DAY_LETTERS, Habit, Option,
  isPicked, toggleOption, maxPts, signed, linkedEntries, dayBonus, maxScore,
} from '../core/model';
import { useData, updateDay, resetDay, restoreDay, dayGen } from '../core/store';
import { streaks, isDone, totalXP, levelInfo, weeklyProgress } from '../core/stats';
import { scoreOn } from '../core/rest';
import { syncNow, getSettings } from '../core/sync';
import { SyncDot, SyncAlert, toast, ask, useSaveRequest } from '../core/ui';
import { GROUPS, GROUP_TONE, moodFor, levelName, dayLevel, GOOD_DAY } from './profile';
import { Jupi, Paquita, HeartMeter, HeartIcon, PawIcon, StrokeIcon, habitIcon } from './art';

const WELCOME_KEY = 'habitos-carol-welcome';

function greeting() {
  const h = new Date().getHours();
  return h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches';
}

function relDay(k: string, today: string) {
  if (k === today) return 'Hoy';
  if (k === addDays(today, -1)) return 'Ayer';
  if (k === addDays(today, -2)) return 'Anteayer';
  return '';
}

function Welcome({ onDone }: { onDone: () => void }) {
  const data = useData();
  return (
    <section class="card welcome" aria-labelledby="welcome-t">
      <h2 id="welcome-t">¡Hola! Jupi y Paquita te dan la bienvenida</h2>
      <ol>
        <li><b>Marca tus hábitos</b> tocando una opción en cada tarjeta. Cada una da huellitas.</li>
        <li><b>El corazón se llena</b> con tus huellitas del día (hasta 100), y Jupi y Paquita se van despertando.</li>
        <li><b>Con {data.config.threshold} o más</b> el día cuenta como «día con mimos» y sigue tu racha. Tienes un comodín por semana.</li>
        <li><b>Todo se guarda solo.</b> «Guardar mi día» es para celebrarlo.</li>
      </ol>
      <button class="btn primary" onClick={onDone}>¡Empezar!</button>
    </section>
  );
}

export function Today({ dateKey, setDateKey, goSettings }: { dateKey: string; setDateKey: (k: string) => void; goSettings: () => void }) {
  const data = useData();
  const c = data.config;
  const today = todayKey();
  const isToday = dateKey === today;
  const day = data.days[dateKey];
  const score = scoreOn(data, dateKey);
  const habits = activeHabits(c);
  const filled = filledCount(day, c);
  const st = streaks(data, today);
  const lv = levelInfo(totalXP(data));
  const mood = moodFor(score, isToday, filled);
  const bonus = dayBonus(day, c);
  // Metas de la semana del día que estás viendo, junto a su hábito
  const weekly = new Map(weeklyProgress(data, dateKey).map((w) => [w.goal.habit, w]));
  const [celebrate, setCelebrate] = useState(false);
  const [resetGen, setResetGen] = useState(0);
  const [showWelcome, setShowWelcome] = useState(() => !localStorage.getItem(WELCOME_KEY) && !Object.keys(data.days).length);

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

  const pick = (h: Habit, o: Option) => {
    const next = toggleOption(h, day?.h[h.id], o);
    const linked = linkedEntries(c, h, next);
    updateDay(dateKey, (d) => {
      if (next) d.h[h.id] = next; else delete d.h[h.id];
      Object.assign(d.h, linked);
    });
  };

  // Últimos 7 días (hasta hoy, o hasta el día que estás viendo si es más antiguo)
  const end = dateKey >= addDays(today, -6) ? today : dateKey;
  const week = Array.from({ length: 7 }, (_, i) => {
    const k = addDays(end, i - 6);
    const l = DAY_LETTERS[(dateOf(k).getDay() + 6) % 7];
    const s = scoreOn(data, k);
    const state = k > today ? 'future' : isDone(data, k) ? 'done' : s > 0 ? 'some' : 'none';
    return { k, l, n: Number(k.slice(8)), s, state };
  });

  const save = () => {
    if (!filled) {
      toast(isToday ? 'Aún no has marcado nada hoy' : 'Este día aún no tiene hábitos marcados', habits[0] ? {
        action: { label: 'Empezar', run: () => document.getElementById(`card-${habits[0].id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' }) },
      } : {});
      return;
    }
    setCelebrate(true);
    if (navigator.vibrate) navigator.vibrate([20, 40, 60]);
    if (getSettings()) syncNow();
  };
  useSaveRequest(save);

  const hasData = !!day && (Object.keys(day.h).length > 0 || !!day.note);
  const rel = relDay(dateKey, today);
  const doReset = async () => {
    const name = rel ? rel.toLowerCase() : longDate(dateKey);
    if (!(await ask({ title: `¿Empezar ${name} de cero?`, body: 'Se borra todo lo marcado ese día, también la nota. Podrás deshacerlo durante unos segundos.', ok: 'Sí, borrar el día', danger: true }))) return;
    const before = day ? JSON.parse(JSON.stringify(day)) : undefined;
    const k = dateKey;
    resetDay(k);
    setResetGen((n) => n + 1);
    toast('Día borrado', { action: { label: 'Deshacer', run: () => { restoreDay(k, before); setResetGen((n) => n + 1); } } });
  };

  return (
    <div class="app today" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header class="top">
        <div class="brand"><HeartIcon />Hábitos Carol</div>
        <div class="top-r"><SyncDot onClick={goSettings} /></div>
      </header>
      <SyncAlert onFix={goSettings} />

      <div class="greet">
        <h1>{isToday ? `${greeting()}, ${c.name || 'Carol'}` : 'Así fue tu día'}</h1>
        <p>{isToday ? 'Un pasito cada día. Hoy vas así de bien:' : 'Puedes cambiar lo que marcaste.'}</p>
      </div>

      <div class="datebar">
        <button class="navbtn" aria-label="Día anterior" onClick={() => setDateKey(addDays(dateKey, -1))}>‹</button>
        <div class="when">
          <strong>{rel ? `${rel} · ` : ''}{longDate(dateKey)}</strong>
          <input type="date" aria-label="Elegir día" value={dateKey} max={today} onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (v && v <= today) setDateKey(v); }} />
        </div>
        <button class="navbtn" aria-label="Día siguiente" disabled={dateKey >= today} onClick={() => setDateKey(addDays(dateKey, 1))}>›</button>
      </div>

      {showWelcome ? <Welcome onDone={() => { localStorage.setItem(WELCOME_KEY, '1'); setShowWelcome(false); }} /> : null}

      <section class="card hero" aria-label="Tu día">
        <div class="hero-row">
          <HeartMeter score={score} max={maxScore(c)} />
          <div class="pets">
            <Jupi size={150} sleepy={mood.jupiSleepy} />
            <span class="paquita-spot"><Paquita size={82} sleepy={mood.paquitaSleepy} /></span>
          </div>
        </div>
        {filled ? (
          <p class="dlevel">
            {isToday && score < 50 ? null : <span class={`lv ${dayLevel(score).id}`}>{dayLevel(score).label}</span>}
            {isToday && score < GOOD_DAY ? <span>{GOOD_DAY - score === 1 ? 'Falta 1 huellita' : `Faltan ${GOOD_DAY - score} huellitas`} para un día bueno</span> : null}
          </p>
        ) : null}
        <p class="bubble" aria-live="polite">{mood.text}</p>
        <div class="hero-foot">
          <span>{filled} de {habits.length} hábitos{bonus ? ` · +${bonus} de plus` : ''}</span>
          <span>Nivel {lv.level} · {levelName(lv.level)}</span>
        </div>
      </section>

      <section class="card weekcard" aria-label="Tus últimos 7 días">
        <div class="card-head">
          <h2 class="h2">Tus últimos 7 días</h2>
          <span class="pill">{st.current} {st.current === 1 ? 'día' : 'días'} con mimos</span>
        </div>
        <div class="week">
          {week.map((w) => (
            <button key={w.k} class={`wday ${w.k === dateKey ? 'sel' : ''}`} disabled={w.state === 'future'}
              aria-label={`${longDate(w.k)}: ${w.s} huellitas${w.state === 'done' ? ', día con mimos' : ''}`} aria-current={w.k === dateKey ? 'date' : undefined}
              onClick={() => setDateKey(w.k)}>
              <span class={`dot ${w.state}`}>{w.state === 'done' ? <PawIcon size={20} /> : null}</span>
              <span class="d">{w.l} {w.n}</span>
            </button>
          ))}
        </div>
        <p class="hint">Desde {c.threshold} huellitas es un día con mimos · comodín de la semana {st.wildcardUsed ? 'usado' : 'disponible'}</p>
      </section>

      {GROUPS.map((g) => {
        const hs = habits.filter((h) => h.group === g.id);
        if (!hs.length) return null;
        const tone = GROUP_TONE[g.id] ?? GROUP_TONE.calma;
        const got = hs.reduce((s, h) => s + (day?.h[h.id] ? Math.min(day.h[h.id].p, maxPts(h)) : 0), 0);
        const top = hs.reduce((s, h) => s + (h.bonus ? 0 : maxPts(h)), 0);
        return (
          <section key={g.id} class="group">
            <h2 class="sect"><span class="gdot" style={{ background: tone.dot }} />{g.label}<span class="gpts"><b>{got < 0 ? signed(got) : got}</b> de {top}</span></h2>
            {hs.map((h) => {
              const e = day?.h[h.id];
              const w = weekly.get(h.id);
              // Los de Sí/No van en una sola línea: la lista es larga
              const mini = h.options.length === 2 && h.options.every((o) => o.label.length <= 3);
              return (
                <div class={`hcard ${e ? 'on' : ''} ${mini ? 'mini' : ''}`} key={h.id} id={`card-${h.id}`}>
                  <div class="hhead">
                    <span class="hicon" style={{ background: tone.tint }}><StrokeIcon d={habitIcon(h.id)} /></span>
                    <span class="htxt">
                      <b>{h.label}{h.bonus ? <span class="plus">plus</span> : null}</b>
                      {h.hint ? <small>{h.hint}</small> : null}
                      {w ? <small class={`wk ${w.met ? 'met' : ''}`}>{w.met ? <HeartIcon size={11} /> : null}{w.count} de {w.times}<span class="wkw"> esta semana</span></small> : null}
                    </span>
                    {mini ? null : <span class={`ring ${e ? 'on' : ''}`} aria-hidden="true">
                      {e ? <svg width="14" height="14" viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round" /></svg> : null}
                    </span>}
                  </div>
                  <div class="opts" role="group" aria-label={h.label} style={{ gridTemplateColumns: `repeat(${h.options.length > 4 && h.options.some((o) => o.label.length > 6) ? 3 : Math.min(h.options.length, 5)}, minmax(0, 1fr))` }}>
                    {h.options.map((o) => {
                      const on = isPicked(h, e, o.id);
                      return (
                        <button key={o.id} class={`opt ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pick(h, o)}>
                          <b>{o.label}</b><small>{signed(o.pts)}</small>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })}
          </section>
        );
      })}

      <Note key={`${dateKey}:${dayGen(dateKey)}:${resetGen}`} dateKey={dateKey} />

      <button class="btn save" onClick={save}><HeartIcon />Guardar mi día</button>
      <button class="btn link" disabled={!hasData} onClick={doReset}>{hasData ? 'Empezar este día de cero' : 'Este día está vacío'}</button>

      {celebrate ? <Celebration score={score} streak={st.current} done={isDone(data, dateKey)} onClose={() => setCelebrate(false)} /> : null}
    </div>
  );
}

function useDebounced(fn: () => void, ms = 600) {
  const t = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const f = useRef(fn);
  f.current = fn;
  useEffect(() => () => { if (t.current) { clearTimeout(t.current); f.current(); } }, []);
  return () => { clearTimeout(t.current); t.current = setTimeout(() => { t.current = undefined; f.current(); }, ms); };
}

function Note({ dateKey }: { dateKey: string }) {
  const data = useData();
  const [note, setNote] = useState(data.days[dateKey]?.note ?? '');
  const commit = useDebounced(() => {
    if ((data.days[dateKey]?.note ?? '') === note) return;
    updateDay(dateKey, (x) => { if (note.trim()) x.note = note; else delete x.note; });
  });
  return (
    <section class="card">
      <label class="lbl"><span class="h2">Nota del día</span>
        <textarea class="field" rows={3} placeholder="¿Algo bonito de hoy? ¿Cómo te has sentido?" value={note}
          onInput={(e) => { setNote((e.target as HTMLTextAreaElement).value); commit(); }} />
      </label>
    </section>
  );
}

function Celebration({ score, streak, done, onClose }: { score: number; streak: number; done: boolean; onClose: () => void }) {
  useEffect(() => { const t = setTimeout(onClose, 3600); return () => clearTimeout(t); }, []);
  return (
    <div class="celebrate" onClick={onClose} role="dialog" aria-label="Día guardado">
      <div class="box">
        <div class="hearts" aria-hidden="true"><HeartIcon size={22} /><HeartIcon size={30} fill="#F3B47A" /><HeartIcon size={22} fill="#B8A4E0" /></div>
        <div class="t">¡Día guardado!</div>
        <div class="pets"><Jupi size={140} /><Paquita size={96} sleepy={score < GOOD_DAY} /></div>
        <div class="p">{score} <span>huellitas · {dayLevel(score).label}</span></div>
        <div class="s">{done
          ? (streak > 1 ? `${streak} días seguidos con mimos. ¡Qué orgullo!` : '¡Día con mimos! Hoy empieza tu racha.')
          : 'Cada pasito cuenta. Mañana, un poquito más.'}</div>
      </div>
    </div>
  );
}
