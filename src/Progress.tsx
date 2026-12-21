import { useState } from 'preact/hooks';
import { activeHabits, dayScore, rangeKeys, todayKey, shortDate, addDays, weekStart, AEROBIC_ID, maxPts, isoWeek } from './model';
import { useData } from './store';
import { habitAverage, isDone, firstKey } from './stats';
import { Header } from './ui';

const RANGES = [
  { id: 7, label: '7 días' },
  { id: 30, label: '30 días' },
  { id: 90, label: '90 días' },
  { id: 365, label: '1 año' },
];

type Series = { values: (number | null)[]; color: string; width?: number; dash?: string; dots?: boolean };

function movingAvg(vals: (number | null)[], n = 7): (number | null)[] {
  return vals.map((_, i) => {
    const w = vals.slice(Math.max(0, i - n + 1), i + 1).filter((x): x is number => x != null);
    return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });
}

function LineChart({ series, keys, min, max, height = 150, goal, unit = '', connect = false }: { series: Series[]; keys: string[]; min: number; max: number; height?: number; goal?: number; unit?: string; connect?: boolean }) {
  const W = 300;
  const n = keys.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => height - ((v - min) / (max - min || 1)) * height;
  const paths = series.map((s) => {
    let d = '';
    let pen = false;
    s.values.forEach((v, i) => {
      if (v == null) { if (!connect) pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
      pen = true;
    });
    return { d, s };
  });
  const dots = series.flatMap((s, si) => (s.dots ?? (si === 0 && n <= 31)) ? s.values.map((v, i) => (v == null ? null : { cx: x(i), cy: y(v), c: s.color })).filter(Boolean) as { cx: number; cy: number; c: string }[] : []);
  const ticks = [max, (max + min) / 2, min];
  return (
    <div class="chart" style={{ paddingLeft: '28px' }}>
      {ticks.map((t) => <span class="ylab" style={{ top: `${(y(t) / height) * 100}%` }} key={t}>{(Math.round(t * 10) / 10).toLocaleString('es-ES')}{unit}</span>)}
      <svg viewBox={`0 0 ${W} ${height}`} height={height} preserveAspectRatio="none" aria-hidden="true">
        {ticks.map((t) => <line key={t} x1="0" x2={W} y1={y(t)} y2={y(t)} stroke="#24305A" stroke-width="1" vector-effect="non-scaling-stroke" />)}
        {goal != null && goal >= min && goal <= max ? <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} stroke="#5BE08C" stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke" /> : null}
        {paths.map((p, i) => <path key={i} d={p.d} fill="none" stroke={p.s.color} stroke-width={p.s.width ?? 2.5} stroke-dasharray={p.s.dash} stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />)}
      </svg>
      {dots.length ? (
        <svg viewBox={`0 0 ${W} ${height}`} height={height} preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: '28px', width: 'calc(100% - 28px)' }} aria-hidden="true">
          {dots.map((d, i) => <line key={i} x1={d.cx} x2={d.cx + 0.01} y1={d.cy} y2={d.cy} stroke={d.c} stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" />)}
        </svg>
      ) : null}
      <div class="xlabs" style={{ paddingLeft: 0 }}><span>{shortDate(keys[0])}</span>{n > 2 ? <span>{shortDate(keys[Math.floor(n / 2)])}</span> : null}<span>{shortDate(keys[n - 1])}</span></div>
    </div>
  );
}

const ptsColor = (p: number, m: number) => (p >= m * 0.85 ? '#FFC93C' : p >= m * 0.6 ? '#FF8A1F' : p >= m * 0.35 ? '#8F5A3A' : '#FF5A6E');
const heatColor = (s: number | null) => s == null ? '#1E2748' : s >= 100 ? '#9EE7FF' : s >= 90 ? '#4CC3FF' : s >= 70 ? '#FFC93C' : s >= 40 ? '#FF8A1F' : '#6B4A3A';

export function Progress({ goSettings }: { goSettings: () => void }) {
  const data = useData();
  const c = data.config;
  const today = todayKey();
  const [range, setRange] = useState(30);
  const habits = activeHabits(c);
  const [habitId, setHabitId] = useState(habits[0]?.id ?? '');
  const keys = rangeKeys(today, range);
  const has = (k: string) => !!data.days[k] && Object.keys(data.days[k].h).length > 0;

  const scores = keys.map((k) => (has(k) ? dayScore(data.days[k], c) : null));
  const recorded = scores.filter((s): s is number => s != null);
  const avg = recorded.length ? Math.round(recorded.reduce((a, b) => a + b, 0) / recorded.length) : 0;
  const best = recorded.length ? Math.max(...recorded) : 0;
  const doneDays = keys.filter((k) => isDone(data.days[k], c)).length;
  // Solo cuentan los días desde que empezaste a registrar (no penaliza a quien acaba de empezar)
  const first = firstKey(data);
  const possible = first ? keys.filter((k) => k >= first).length : 0;

  const habit = habits.find((h) => h.id === habitId) ?? habits[0];
  const hVals = keys.map((k) => data.days[k]?.h[habit?.id ?? '']?.p ?? null);
  const hm = habit ? maxPts(habit) : 10;
  const hRec = hVals.filter((v): v is number => v != null);
  const hAvg = hRec.length ? hRec.reduce((a, b) => a + b, 0) / hRec.length : null;
  const hGood = hRec.filter((v) => v >= hm * 0.7).length;

  const aerMin = keys.reduce((a, k) => a + (data.days[k]?.h[AEROBIC_ID]?.v ?? 0), 0);
  const actCount: Record<string, number> = {};
  keys.forEach((k) => (data.days[k]?.acts ?? []).forEach((a) => { actCount[a] = (actCount[a] ?? 0) + 1; }));

  // Peso: todo el rango con días con peso
  const wVals = keys.map((k) => data.days[k]?.weight ?? null);
  const wRec = wVals.filter((v): v is number => v != null);
  const wMin = wRec.length ? Math.floor(Math.min(...wRec, c.weightGoal ?? Infinity) - 1) : 0;
  const wMax = wRec.length ? Math.ceil(Math.max(...wRec) + 1) : 1;
  const bpS = keys.map((k) => data.days[k]?.bp?.s ?? null);
  const bpD = keys.map((k) => data.days[k]?.bp?.d ?? null);
  const bpRec = [...bpS, ...bpD].filter((v): v is number => v != null);

  // Mapa del año: 53 semanas hasta hoy
  const heatStart = addDays(weekStart(today), -52 * 7);
  const heat = Array.from({ length: 53 * 7 }, (_, i) => {
    const k = addDays(heatStart, i);
    return { k, s: k > today ? undefined : has(k) ? dayScore(data.days[k], c) : null };
  });

  // Revisión semanal
  const thisWeek = rangeKeys(today, ((new Date().getDay() + 6) % 7) + 1);
  const lastStart = addDays(weekStart(today), -7);
  const lastWeek = rangeKeys(addDays(lastStart, 6), 7);

  return (
    <div class="app">
      <Header title="PROGRESO" onSync={goSettings} />
      <div class="seg" role="group" aria-label="Periodo">
        {RANGES.map((r) => <button key={r.id} class={`chip ${range === r.id ? 'on' : ''}`} aria-pressed={range === r.id} onClick={() => setRange(r.id)}>{r.label}</button>)}
      </div>

      <section class="card">
        <div class="card-head"><h2 class="h2">NIVEL DE PODER</h2><span class="sub">línea fina: media de 7 días</span></div>
        <div class="stats3">
          <div class="stat"><b>{avg * 100}</b><span>media</span></div>
          <div class="stat"><b style={{ color: 'var(--gold)' }}>{best * 100}</b><span>mejor día</span></div>
          <div class="stat"><b>{possible ? `${doneDays}/${possible}` : '—'}</b><span>días cumplidos</span></div>
        </div>
        {recorded.length ? (
          <LineChart keys={keys} min={0} max={best > 100 ? 110 : 100} goal={c.threshold}
            series={[{ values: scores, color: '#FF8A1F' }, { values: movingAvg(scores), color: '#4CC3FF', width: 1.5, dash: '4 3' }]} />
        ) : <div class="empty">Aún no hay días registrados en este periodo.</div>}
      </section>

      <section class="card">
        <h2 class="h2">POR HÁBITO</h2>
        <div class="chips-free" role="group" aria-label="Hábito">
          {habits.map((h) => <button key={h.id} class={`chip small ${habit?.id === h.id ? 'on' : ''}`} aria-pressed={habit?.id === h.id} onClick={() => setHabitId(h.id)}>{h.label.replace(/\s*\(.*\)/, '')}</button>)}
        </div>
        {habit ? (
          <>
            <div class="stats3">
              <div class="stat"><b>{hAvg == null ? '—' : hAvg.toFixed(1).replace('.', ',')}</b><span>media /{hm}</span></div>
              <div class="stat"><b style={{ color: 'var(--gold)' }}>{hRec.length ? Math.round((hGood / hRec.length) * 100) : 0}%</b><span>días buenos</span></div>
              <div class="stat"><b>{hRec.length}</b><span>registros</span></div>
            </div>
            {hRec.length ? (
              <div>
                <div class="bars" aria-hidden="true">
                  {hVals.map((v, i) => <div key={i} style={{ height: v == null ? '2px' : `${Math.max(4, (v / hm) * 100)}%`, background: v == null ? '#1E2748' : ptsColor(v, hm) }} />)}
                </div>
                <div class="xlabs" style={{ paddingLeft: 0 }}><span>{shortDate(keys[0])}</span><span>{shortDate(keys[keys.length - 1])}</span></div>
              </div>
            ) : <div class="empty">Sin registros de {habit.label.toLowerCase()} en este periodo.</div>}
            {habit.id === AEROBIC_ID ? (
              <p class="hint"><b>{aerMin}</b> minutos de aeróbico en total
                {Object.keys(actCount).length ? ' · ' + Object.entries(actCount).sort((a, b) => b[1] - a[1]).map(([a, n]) => `${a} ${n}`).join(' · ') : ''}</p>
            ) : null}
          </>
        ) : null}
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">PESO</h2>{c.weightGoal ? <span class="sub">objetivo <b>{String(c.weightGoal).replace('.', ',')} kg</b> (verde)</span> : null}</div>
        {wRec.length ? (
          <>
            <div class="stats3">
              <div class="stat"><b>{wRec[wRec.length - 1].toFixed(1).replace('.', ',')}</b><span>último (kg)</span></div>
              <div class="stat"><b class={wRec[wRec.length - 1] - wRec[0] <= 0 ? 'up' : 'down'}>{(wRec[wRec.length - 1] - wRec[0] > 0 ? '+' : '') + (wRec[wRec.length - 1] - wRec[0]).toFixed(1).replace('.', ',')}</b><span>cambio</span></div>
              <div class="stat"><b>{wRec.length}</b><span>pesajes</span></div>
            </div>
            <LineChart keys={keys} min={wMin} max={wMax} goal={c.weightGoal} connect
              series={[{ values: wVals, color: '#FFC93C', dots: true }]} />
          </>
        ) : <div class="empty">Apunta tu peso en «Medidas» para ver la evolución.</div>}
      </section>

      {bpRec.length ? (
        <section class="card">
          <div class="card-head"><h2 class="h2">TENSIÓN</h2><span class="sub"><b style={{ color: '#FF5A6E' }}>alta</b> · <b style={{ color: '#4CC3FF' }}>baja</b></span></div>
          <LineChart keys={keys} min={Math.floor(Math.min(...bpRec) / 10) * 10 - 10} max={Math.ceil(Math.max(...bpRec) / 10) * 10 + 10}
            connect series={[{ values: bpS, color: '#FF5A6E', dots: true }, { values: bpD, color: '#4CC3FF', dots: true }]} />
        </section>
      ) : null}

      <section class="card">
        <div class="card-head"><h2 class="h2">TU AÑO</h2><span class="sub">cada cuadro es un día</span></div>
        <div class="heat" role="img" aria-label="Mapa de calor del último año">
          {heat.map((h) => <div key={h.k} title={h.s != null ? `${shortDate(h.k)}: ${h.s}` : shortDate(h.k)} style={{ background: h.s === undefined ? 'transparent' : heatColor(h.s), outline: h.k === today ? '1px solid #fff' : undefined }} />)}
        </div>
        <div class="legend"><span>menos</span><i style={{ background: '#1E2748' }} /><i style={{ background: '#6B4A3A' }} /><i style={{ background: '#FF8A1F' }} /><i style={{ background: '#FFC93C' }} /><i style={{ background: '#4CC3FF' }} /><i style={{ background: '#9EE7FF' }} /><span>más</span></div>
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">REVISIÓN SEMANAL</h2><span class="sub">semana {isoWeek(today)} vs. {isoWeek(lastStart)}</span></div>
        <table class="review">
          <thead><tr><th>Hábito</th><th style={{ textAlign: 'right' }}>Esta</th><th style={{ textAlign: 'right' }}>Anterior</th><th><span class="sr">Tendencia</span></th></tr></thead>
          <tbody>
            {habits.map((h) => {
              const a = habitAverage(data, h.id, thisWeek);
              const b = habitAverage(data, h.id, lastWeek);
              const diff = a != null && b != null ? a - b : null;
              return (
                <tr key={h.id}>
                  <td>{h.label.replace(/\s*\(.*\)/, '')}</td>
                  <td class="n">{a == null ? '—' : a.toFixed(1).replace('.', ',')}</td>
                  <td class="n" style={{ color: 'var(--muted)' }}>{b == null ? '—' : b.toFixed(1).replace('.', ',')}</td>
                  <td class={`n ${diff == null || Math.abs(diff) < 0.5 ? '' : diff > 0 ? 'up' : 'down'}`} aria-label={diff == null || Math.abs(diff) < 0.5 ? 'igual' : diff > 0 ? 'mejor' : 'peor'}>{diff == null || Math.abs(diff) < 0.5 ? '=' : diff > 0 ? '▲' : '▼'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
