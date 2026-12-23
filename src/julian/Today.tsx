import { useEffect, useRef, useState } from 'preact/hooks';
import {
  AEROBIC_ID, activeHabits, todayKey, addDays, weekStart, longDate,
  DAY_LETTERS, Habit, Option, Rest, maxPts, newId, isPicked, toggleOption, entryLabel, linkedEntries, dayBonus, maxScore,
} from '../core/model';
import { useData, updateDay, resetDay, restoreDay, dayGen } from '../core/store';
import { streaks, isDone, firstKey } from '../core/stats';
import { restOn, scoreOn, shareOn, trained } from '../core/rest';
import { syncNow, getSettings } from '../core/sync';
import { SyncDot, SyncAlert, toast, useSaveRequest } from '../core/ui';
import { AppIcon, habitArt } from './art';
import { GROUPS, GroupId, rankFor } from './profile';
import { updateConfig } from '../core/store';

/** Color de cada sección: clase de la tarjeta y tinta del check marcado. */
const TONE: Record<GroupId, { cls: string; ink: string }> = {
  despertar: { cls: 't-gold', ink: '#7E5006' },
  combustible: { cls: 't-teal', ink: '#0D6E6E' },
  mente: { cls: 't-purple', ink: '#47308F' },
  entrenamiento: { cls: 't-orange', ink: '#B2470D' },
};

const WELCOME_KEY = 'habitos-welcome';

/** Primera vez: qué es esto y cómo se puntúa, en 20 segundos. */
function Welcome({ onDone }: { onDone: () => void }) {
  const data = useData();
  const [name, setName] = useState(data.config.name ?? '');
  const finish = (e?: Event) => {
    e?.preventDefault();
    const v = name.trim();
    if (v && v !== data.config.name) updateConfig((c) => { c.name = v.slice(0, 24); });
    onDone();
  };
  return (
    <section class="welcome" aria-labelledby="welcome-t">
      <h2 id="welcome-t">¡Bienvenido a tu dojo!</h2>
      <ol>
        <li><b>Marca tus hábitos</b> cada día tocando cada tarjeta. Cada uno da puntos de ki.</li>
        <li><b>Tu nota del día</b> llena la barra de ki y te sube de rango: Aprendiz, Guerrero, Élite y Legendario.</li>
        <li><b>Llega a {data.config.threshold} puntos</b> para mantener la racha. Tienes un comodín por semana.</li>
        <li><b>Todo se guarda solo.</b> Pulsa GUARDAR para celebrar el día.</li>
      </ol>
      <form class="addrow" onSubmit={finish}>
        <input class="field" maxLength={24} placeholder="¿Cómo te llamas? (opcional)" aria-label="Tu nombre" value={name} onInput={(e) => setName((e.target as HTMLInputElement).value)} />
        <button class="btn primary" type="submit">Empezar</button>
      </form>
    </section>
  );
}

function relDay(k: string, today: string) {
  if (k === today) return 'Hoy';
  if (k === addDays(today, -1)) return 'Ayer';
  if (k === addDays(today, -2)) return 'Anteayer';
  return '';
}

const Bolt = ({ size = 16, fill = 'currentColor' }: { size?: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M13 2 4 14h7l-1 8 9-12h-7z" fill={fill} /></svg>
);
const HexBg = () => (
  <svg class="hexfill" aria-hidden="true"><rect width="100%" height="100%" fill="url(#hex)" /></svg>
);

/** Número con un decimal como mucho, con coma. */
const num = (n: number) => String(Math.round(n * 10) / 10).replace('.', ',');

/** Etiqueta y explicación de un hábito que hoy no vale lo normal. */
const restTag = (r: Rest) => (r.w === 0 ? 'DESCANSO' : r.free ? 'CUMPLIDO' : 'MITAD');
function restText(r: Rest, done: boolean) {
  if (r.w === 0) return done ? 'Lo hiciste también el día anterior: no puntúa, pero tampoco resta.' : 'Lo hiciste el día anterior. No puntúa, y sus puntos se reparten entre los demás hábitos.';
  const half = r.w < 1 ? 'Lo hiciste dos días antes: vale la mitad' : '';
  if (r.free) return `Ya has cumplido tu objetivo de la semana: si no lo haces, no resta.${half ? ` ${half}.` : ' Si lo haces, suma.'}`;
  return `${half}, y la otra mitad se reparte entre los demás hábitos.`;
}

export function Today({ dateKey, setDateKey, goSettings }: { dateKey: string; setDateKey: (k: string) => void; goSettings: () => void }) {
  const data = useData();
  const c = data.config;
  const today = todayKey();
  const day = data.days[dateKey];
  const score = scoreOn(data, dateKey);
  const { rank, next, index } = rankFor(score);
  const st = streaks(data, today);
  const habits = activeHabits(c);
  const filled = habits.filter((h) => day?.h[h.id]).length;
  // Descansos: lo que hoy no hace falta hacer no cuenta como pendiente
  const rest = restOn(data, dateKey);
  const share = shareOn(data, dateKey);
  const resting = (h: Habit) => { const r = rest.get(h.id); return !!r && (r.w === 0 || r.free); };
  const off = habits.filter((h) => resting(h) && !day?.h[h.id]).length;
  const [celebrate, setCelebrate] = useState(false);
  const [open, setOpen] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [resetGen, setResetGen] = useState(0);
  const [showWelcome, setShowWelcome] = useState(() => !localStorage.getItem(WELCOME_KEY) && !Object.keys(data.days).length);
  const resetRef = useRef<HTMLElement>(null);
  useEffect(() => {
    if (confirmReset) resetRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [confirmReset]);

  // Al cambiar de día se cierran las tarjetas abiertas
  useEffect(() => { setOpen(null); setConfirmReset(false); }, [dateKey]);

  // Destello de la barra de ki al subir de rango
  const kiRef = useRef<HTMLDivElement>(null);
  const prev = useRef({ dateKey, index });
  useEffect(() => {
    if (prev.current.dateKey === dateKey && index > prev.current.index && kiRef.current) {
      const el = kiRef.current;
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

  const pick = (h: Habit, o: Option) => {
    const nextEntry = toggleOption(h, day?.h[h.id], o);
    const linked = linkedEntries(c, h, nextEntry);
    updateDay(dateKey, (d) => {
      if (nextEntry) d.h[h.id] = nextEntry; else delete d.h[h.id];
      Object.assign(d.h, linked);
    });
    if (h.multi || h.id === AEROBIC_ID) return; // se quedan abiertas: se puede marcar más
    if (!nextEntry) { setOpen(null); return; }
    // Abre el siguiente hábito sin marcar, para ir rellenando seguido
    const pos = habits.findIndex((x) => x.id === h.id);
    const nextOpen = habits.slice(pos + 1).find((x) => !day?.h[x.id] && !linked[x.id] && !resting(x));
    setOpen(nextOpen ? nextOpen.id : null);
  };
  const toggleAct = (a: string) => updateDay(dateKey, (d) => {
    const s = new Set(d.acts ?? []);
    s.has(a) ? s.delete(a) : s.add(a);
    d.acts = [...s];
  });

  // Semana en orbes
  const ws = weekStart(dateKey);
  const first = firstKey(data);
  const week = DAY_LETTERS.map((l, i) => {
    const k = addDays(ws, i);
    const s = scoreOn(data, k);
    const done = isDone(data, k);
    const state = k > today ? 'future' : done ? 'done' : k === today ? 'charging' : !first || k < first ? 'empty' : 'miss';
    return { k, l, s, state };
  });
  const past = week.filter((w) => w.state !== 'future' && data.days[w.k]);
  const avg = past.length ? Math.round(past.reduce((a, w) => a + w.s, 0) / past.length) : 0;

  const save = () => {
    setOpen(null);
    if (!filled) {
      // Nada que celebrar todavía: llevar al primer hábito
      const first = habits[0];
      toast(dateKey === today ? 'Aún no has marcado nada hoy' : 'Este día aún no tiene hábitos marcados', first ? {
        action: { label: 'Empezar', run: () => { setOpen(first.id); requestAnimationFrame(() => document.getElementById(`card-${first.id}`)?.scrollIntoView({ behavior: 'smooth', block: 'center' })); } },
      } : {});
      return;
    }
    setCelebrate(true);
    if (navigator.vibrate) navigator.vibrate([20, 40, 60]);
    if (getSettings()) syncNow();
  };
  useSaveRequest(save);

  const rel = relDay(dateKey, today);
  const inputsKey = `${dateKey}:${dayGen(dateKey)}:${resetGen}`;
  const hasData = !!day && (Object.keys(day.h).length > 0 || !!day.acts?.length || day.weight != null || !!day.bp || !!day.goals?.length || !!day.note);
  const doReset = () => {
    const before = day ? JSON.parse(JSON.stringify(day)) : undefined;
    const k = dateKey;
    resetDay(k);
    setResetGen((n) => n + 1);
    setConfirmReset(false);
    setOpen(null);
    toast('Día reiniciado: sin datos', { action: { label: 'Deshacer', run: () => { restoreDay(k, before); setResetGen((n) => n + 1); } } });
    if (navigator.vibrate) navigator.vibrate(30);
  };
  const dayName = rel ? rel.toLowerCase() : longDate(dateKey);
  const power = (score * 100).toLocaleString('es-ES');
  const bonus = dayBonus(day, c);
  const kiMsg = score >= 100 ? `¡Día perfecto!${bonus ? ` Con +${bonus} de plus solar` : ''}`
    : next ? `¡A por el rango ${next.name}! Faltan ${next.min - score} puntos` : '¡Poder legendario desbloqueado!';

  return (
    <div class="app today" onTouchStart={onTouchStart} onTouchEnd={onTouchEnd}>
      <header class="dojo">
        <div class="brand">
          <AppIcon />
          <div><b>HÁBITOS</b><small>DOJO PERSONAL</small></div>
          <SyncDot onClick={goSettings} />
        </div>
        <div class="profile" role="img" aria-label={`Nivel de poder ${power}, rango ${rank.name}`}>
          <span class="avatar">
            <svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="8.5" r="4.2" fill="#0B1430" stroke="#FFC93C" stroke-width="1.5" /><path d="M7.6 7.4h8.8" stroke="#FF5A6E" stroke-width="1.8" /><path d="M4 22c0-4.5 3.6-7.5 8-7.5s8 3 8 7.5" fill="#0B1430" stroke="#FFC93C" stroke-width="1.5" /></svg>
          </span>
          <span><b>{c.name ? `GUERRERO: ${c.name.toUpperCase()}` : 'GUERRERO'}</b><small style={{ color: rank.color }}>PODER {power} · {rank.name}</small></span>
        </div>
      </header>

      <SyncAlert onFix={goSettings} />
      {showWelcome ? <Welcome onDone={() => { localStorage.setItem(WELCOME_KEY, '1'); setShowWelcome(false); }} /> : null}

      <div class="titlebox">
        <h1 class="mega">ENTRENAMIENTO</h1>
        <div class="datebar">
          <button class="navbtn" aria-label="Día anterior" onClick={() => setDateKey(addDays(dateKey, -1))}>‹</button>
          <div class="when">
            <strong>{rel ? `${rel} · ` : ''}{longDate(dateKey)}</strong>
            <small>{dateKey !== today ? 'Toca para elegir otro día' : 'Desliza o toca para cambiar de día'}</small>
            <input type="date" aria-label="Elegir día" value={dateKey} max={today} onChange={(e) => { const v = (e.target as HTMLInputElement).value; if (v && v <= today) setDateKey(v); }} />
          </div>
          <button class="navbtn" aria-label="Día siguiente" disabled={dateKey >= today} onClick={() => setDateKey(addDays(dateKey, 1))}>›</button>
        </div>
      </div>

      <section class="orbs" aria-label="Tu semana">
        <div class="orbrow">
          {week.map((w) => (
            <button key={w.k} class={`orbday ${w.k === dateKey ? 'sel' : ''}`} disabled={w.state === 'future'}
              aria-label={`${longDate(w.k)}: ${w.s} puntos${w.state === 'done' ? ', cumplido' : ''}`} aria-current={w.k === dateKey ? 'date' : undefined}
              onClick={() => setDateKey(w.k)}>
              <span class={`orb ${w.state}`}><Bolt fill={w.state === 'done' || w.state === 'charging' ? '#7A2E00' : '#2A2219'} /></span>
              <span class="d">{w.l}</span>
            </button>
          ))}
        </div>
        <p>
          Racha: {st.current} {st.current === 1 ? 'día' : 'días'} · comodín {st.wildcardUsed ? 'usado' : 'listo'}
          {past.length ? <span class="avg"> · media {avg}</span> : null}
        </p>
      </section>

      <section class="ki" ref={kiRef}>
        <div class="kihead"><h2>BARRA DE KI DIARIA</h2><span class="pct">{score}%</span></div>
        <div class={`kibar ${score > 100 ? 'over' : ''}`} role="progressbar" aria-label="Nota del día" aria-valuemin={0} aria-valuemax={maxScore(c)} aria-valuenow={score}>
          <div class="kifill" style={{ width: `${Math.min(score, 100)}%` }} />
          <svg viewBox="0 0 300 30" preserveAspectRatio="none" aria-hidden="true"><polyline points="0,18 40,10 70,20 110,6 150,22 190,9 230,19 260,8 300,16" fill="none" stroke="#fff" stroke-width="1.6" opacity=".75" /></svg>
        </div>
        <div class="kimsg"><span>{kiMsg}</span></div>
        <small class="kicount">{filled} de {habits.length - off} hábitos marcados{off ? ` · ${off} en descanso` : ''}{bonus ? <> · <b class="sunplus">☀ +{bonus} de plus</b></> : null}</small>
        {share.pts > 0 ? <small class="kicount share">Descanso: {num(share.pts)} puntos repartidos entre los demás hábitos</small> : null}
      </section>

      {GROUPS.map((g) => {
        const hs = habits.filter((h) => h.group === g.id);
        if (!hs.length) return null;
        const tone = TONE[g.id];
        return (
          <section key={g.id} class="group">
            <h2 class="sect"><span>{g.label}</span><i /></h2>
            {hs.map((h) => {
              const e = day?.h[h.id];
              const art = habitArt(h.id);
              const isOpen = open === h.id;
              const r = rest.get(h.id);
              const pause = !e && resting(h);
              // Puntos que da de verdad a la nota de ese día, con el reparto incluido
              const x = h.bonus ? 1 : (r?.w ?? 1) * share.x;
              const ki = (e ? e.p : 0) * x;
              const extra = !r && !h.bonus && share.pts > 0;
              const more = !extra ? '' : e ? (ki - e.p >= 0.05 ? ` · +${num(ki - e.p)} del reparto` : '') : ` · vale hasta ${num(maxPts(h) * x)}`;
              return (
                <div class={`hcard ${tone.cls} ${isOpen ? 'open' : ''}`} key={h.id} id={`card-${h.id}`}>
                  <div class="slab"><HexBg /></div>
                  <button class="head" aria-expanded={isOpen} aria-controls={`opts-${h.id}`} onClick={() => setOpen(isOpen ? null : h.id)}>
                    <span class="ibox">
                      <svg width="34" height="34" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={art.icon} /></svg>
                      <span class="kib">+{num(ki)} KI</span>
                    </span>
                    <span class="txt">
                      <b>{h.label.toUpperCase()}{h.bonus ? <span class="plus" title="Plus: suma puntos extra, no resta si no lo haces">PLUS</span> : null}{r ? <span class="plus rest">{restTag(r)}</span> : null}</b>
                      {art.sub ? <small>{art.sub}</small> : null}
                      <span class="det">{e ? entryLabel(h, e) : pause ? (r!.w === 0 ? 'Toca descansar' : 'Objetivo de la semana cumplido') : 'Toca para marcar'}{more ? <span class="more">{more}</span> : null}</span>
                    </span>
                    <span class={`check ${e ? 'on' : ''} ${pause ? 'pause' : ''}`}>
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke={e ? tone.ink : 'rgba(255,255,255,.55)'} stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d={pause ? 'M9 6.5v11M15 6.5v11' : 'm5 12 5 5L19 7'} /></svg>
                    </span>
                  </button>
                  {isOpen ? (
                    <div class="body" id={`opts-${h.id}`}>
                      {r ? <span class="hint2">{restText(r, trained(h, e))}</span> : null}
                      {h.hint ? <span class="hint2">{h.hint}</span> : null}
                      <div class="copts" role="group" aria-label={h.label}>
                        {h.options.map((o) => {
                          const on = isPicked(h, e, o.id);
                          return <button key={o.id} class={`cchip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => pick(h, o)}>{o.label}</button>;
                        })}
                      </div>
                      {h.id === AEROBIC_ID && c.activities.length ? (
                        <>
                          <span class="hint2">Qué has hecho (puedes marcar varios)</span>
                          <div class="copts free">
                            {c.activities.map((a) => {
                              const on = !!day?.acts?.includes(a);
                              return <button key={a} class={`cchip ${on ? 'on' : ''}`} aria-pressed={on} onClick={() => toggleAct(a)}>{a}</button>;
                            })}
                          </div>
                        </>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              );
            })}
          </section>
        );
      })}

      <section class="group">
        <h2 class="sect"><span>Registro del día</span><i /></h2>
        <Measures key={inputsKey} dateKey={dateKey} />
        <Missions key={`m-${inputsKey}`} dateKey={dateKey} />
      </section>

      <section class="reset" ref={resetRef}>
        {confirmReset ? (
          <div class="reset-box" role="alertdialog" aria-labelledby="reset-t" aria-describedby="reset-d">
            <b id="reset-t">¿Reiniciar {dayName}?</b>
            <span id="reset-d">Se borra todo lo de este día: hábitos, actividades, peso, tensión, misiones y nota. Queda como si no hubieras introducido nada. Podrás deshacerlo durante unos segundos.</span>
            <div class="btn-row">
              <button class="btn ghost" onClick={() => setConfirmReset(false)}>Cancelar</button>
              <button class="btn danger-fill" onClick={doReset}>Sí, borrar el día</button>
            </div>
          </div>
        ) : (
          <button class="btn danger" disabled={!hasData} onClick={() => setConfirmReset(true)}>
            {hasData ? 'Reiniciar este día' : 'Este día está vacío'}
          </button>
        )}
      </section>

      <p class="hint center">Todo se guarda solo al tocarlo. El botón GUARDAR celebra el día{getSettings() ? ' y sincroniza al momento' : ''}.</p>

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
    <section class="hcard t-blue pad">
      <h3 class="ctitle">MEDIDAS <small>opcional</small></h3>
      <div class="grid2">
        <label class="lbl">Peso (kg)
          <input class="field" inputMode="decimal" placeholder="78,4" value={w} onInput={(e) => { setW((e.target as HTMLInputElement).value); commitW(); }} />
        </label>
        <div class="lbl">
          <span id="bp-lbl">Tensión</span>
          <div class="bp" role="group" aria-labelledby="bp-lbl">
            <input class="field" inputMode="numeric" placeholder="120" aria-label="Tensión alta (sistólica)" value={s} onInput={(e) => { setS((e.target as HTMLInputElement).value); commitBp(); }} />
            <span class="slash" aria-hidden="true">/</span>
            <input class="field" inputMode="numeric" placeholder="80" aria-label="Tensión baja (diastólica)" value={di} onInput={(e) => { setDi((e.target as HTMLInputElement).value); commitBp(); }} />
          </div>
          {!!s.trim() !== !!di.trim() ? <small class="fieldhint">Pon las dos cifras para guardarla</small> : null}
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
  const remove = (id: string) => {
    const i = goals.findIndex((g) => g.id === id);
    const g = goals[i];
    updateDay(dateKey, (x) => { x.goals = (x.goals ?? []).filter((y) => y.id !== id); });
    if (g) toast('Misión borrada', { action: { label: 'Deshacer', run: () => updateDay(dateKey, (x) => { const l = [...(x.goals ?? [])]; if (!l.some((y) => y.id === g.id)) l.splice(Math.min(i, l.length), 0, g); x.goals = l; }) } });
  };
  const bring = () => updateDay(dateKey, (x) => {
    x.goals = [...(x.goals ?? []), ...pending.map((g) => ({ id: newId('g'), text: g.text, done: false }))];
  });

  const done = goals.filter((g) => g.done).length;
  return (
    <section class="hcard t-purple pad">
      <div class="card-head">
        <h3 class="ctitle">MISIONES DEL DÍA</h3>
        <span class="count">{goals.length ? `${done}/${goals.length}` : ''}</span>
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
