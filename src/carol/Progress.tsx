import { useState } from 'preact/hooks';
import { activeHabits, dayScore, rangeKeys, todayKey, shortDate, addDays, weekStart, AEROBIC_ID, maxPts, isoWeek } from '../core/model';
import { useData } from '../core/store';
import { habitAverage, isDone, firstKey } from '../core/stats';
import { Header } from '../core/ui';
import { GROUPS } from './profile';
import { LineChart, movingAvg } from '../core/chart';

const RANGES = [
  { id: 7, label: '7 días' },
  { id: 30, label: '30 días' },
  { id: 90, label: '90 días' },
  { id: 365, label: '1 año' },
];

const GRID = '#EADBEF';
const ptsColor = (r: number) => (r >= 0.85 ? '#E58AA0' : r >= 0.6 ? '#F4A3B5' : r >= 0.35 ? '#F3C79E' : '#D9CCE0');
const heatColor = (s: number | null) => s == null ? '#F3ECEF' : s >= 90 ? '#D9667F' : s >= 70 ? '#EE8FA6' : s >= 40 ? '#F7C1CE' : '#FBE3EA';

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
  const first = firstKey(data);
  const possible = first ? keys.filter((k) => k >= first).length : 0;

  const habit = habits.find((h) => h.id === habitId) ?? habits[0];
  const hVals = keys.map((k) => data.days[k]?.h[habit?.id ?? '']?.p ?? null);
  const hm = habit ? maxPts(habit) : 10;
  // Los hábitos sin puntos (Los remedios) se miden por hecho / no hecho
  const ratios = keys.map((k) => { const e = data.days[k]?.h[habit?.id ?? '']; return e ? (hm > 0 ? Math.max(0, Math.min(1, e.p / hm)) : e.o === 'no' ? 0 : 1) : null; });
  const hRec = hVals.filter((v): v is number => v != null);
  const hAvg = hRec.length ? hRec.reduce((a, b) => a + b, 0) / hRec.length : null;
  const hGood = ratios.filter((v) => v != null && v >= 0.7).length;
  const aerMin = keys.reduce((a, k) => a + (data.days[k]?.h[AEROBIC_ID]?.v ?? 0), 0);

  const heatStart = addDays(weekStart(today), -52 * 7);
  const heat = Array.from({ length: 53 * 7 }, (_, i) => {
    const k = addDays(heatStart, i);
    return { k, s: k > today ? undefined : has(k) ? dayScore(data.days[k], c) : null };
  });

  const thisWeek = rangeKeys(today, ((new Date().getDay() + 6) % 7) + 1);
  const lastStart = addDays(weekStart(today), -7);
  const lastWeek = rangeKeys(addDays(lastStart, 6), 7);

  return (
    <div class="app">
      <Header title="Tu progreso" onSync={goSettings} />
      <div class="seg" role="group" aria-label="Periodo">
        {RANGES.map((r) => <button key={r.id} class={`chip ${range === r.id ? 'on' : ''}`} aria-pressed={range === r.id} onClick={() => setRange(r.id)}>{r.label}</button>)}
      </div>

      <section class="card">
        <div class="card-head"><h2 class="h2">Huellitas de cada día</h2><span class="sub">punteada: media de 7 días</span></div>
        <div class="stats3">
          <div class="stat"><b>{avg}</b><span>media</span></div>
          <div class="stat"><b>{best}</b><span>mejor día</span></div>
          <div class="stat"><b>{possible ? `${doneDays}/${possible}` : '—'}</b><span>días con mimos</span></div>
        </div>
        {recorded.length ? (
          <LineChart keys={keys} min={0} max={best > 100 ? 110 : 100} goal={c.threshold} grid={GRID} goalColor="#9DCBB0"
            series={[{ values: scores, color: '#E58AA0' }, { values: movingAvg(scores), color: '#B8A4E0', width: 1.5, dash: '4 3' }]} />
        ) : <div class="empty">Aún no hay días registrados en este periodo.</div>}
      </section>

      <section class="card">
        <h2 class="h2">Por hábito</h2>
        <select class="field" aria-label="Hábito" value={habit?.id} onChange={(e) => setHabitId((e.target as HTMLSelectElement).value)}>
          {GROUPS.map((g) => {
            const hs = habits.filter((h) => h.group === g.id);
            return hs.length ? <optgroup key={g.id} label={g.label}>{hs.map((h) => <option key={h.id} value={h.id}>{h.label}</option>)}</optgroup> : null;
          })}
        </select>
        {habit ? (
          <>
            <div class="stats3">
              <div class="stat"><b>{hAvg == null || hm <= 0 ? '—' : hAvg.toFixed(1).replace('.', ',')}</b><span>{hm > 0 ? `media de ${hm}` : 'sin puntos'}</span></div>
              <div class="stat"><b>{hRec.length ? Math.round((hGood / hRec.length) * 100) : 0}%</b><span>días buenos</span></div>
              <div class="stat"><b>{hRec.length}</b><span>registros</span></div>
            </div>
            {hRec.length ? (
              <div>
                <div class="bars" aria-hidden="true">
                  {ratios.map((v, i) => <div key={i} style={{ height: v == null ? '2px' : `${Math.max(4, v * 100)}%`, background: v == null ? '#F3ECEF' : ptsColor(v) }} />)}
                </div>
                <div class="xlabs"><span>{shortDate(keys[0])}</span><span>{shortDate(keys[keys.length - 1])}</span></div>
              </div>
            ) : <div class="empty">Sin registros de {habit.label.toLowerCase()} en este periodo.</div>}
            {habit.id === AEROBIC_ID ? <p class="hint">Unos <b>{aerMin}</b> minutos de aeróbico en este periodo.</p> : null}
          </>
        ) : null}
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">Tu año</h2><span class="sub">cada cuadrito es un día</span></div>
        <div class="heat" role="img" aria-label="Mapa del último año">
          {heat.map((h) => <div key={h.k} title={h.s != null ? `${shortDate(h.k)}: ${h.s}` : shortDate(h.k)} style={{ background: h.s === undefined ? 'transparent' : heatColor(h.s), outline: h.k === today ? '1.5px solid #4B3550' : undefined }} />)}
        </div>
        <div class="legend"><span>menos</span><i style={{ background: '#F3ECEF' }} /><i style={{ background: '#FBE3EA' }} /><i style={{ background: '#F7C1CE' }} /><i style={{ background: '#EE8FA6' }} /><i style={{ background: '#D9667F' }} /><span>más</span></div>
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">Esta semana y la anterior</h2><span class="sub">semana {isoWeek(today)} y {isoWeek(lastStart)}</span></div>
        <table class="review">
          <thead><tr><th>Hábito</th><th style={{ textAlign: 'right' }}>Esta</th><th style={{ textAlign: 'right' }}>Anterior</th><th><span class="sr">Tendencia</span></th></tr></thead>
          <tbody>
            {GROUPS.flatMap((g) => habits.filter((h) => h.group === g.id && maxPts(h) > 0)).map((h) => {
              const a = habitAverage(data, h.id, thisWeek);
              const b = habitAverage(data, h.id, lastWeek);
              const diff = a != null && b != null ? a - b : null;
              const same = diff == null || Math.abs(diff) < maxPts(h) * 0.05;
              return (
                <tr key={h.id}>
                  <td>{h.label}</td>
                  <td class="n">{a == null ? '—' : a.toFixed(1).replace('.', ',')}</td>
                  <td class="n soft">{b == null ? '—' : b.toFixed(1).replace('.', ',')}</td>
                  <td class={`n ${same ? '' : diff! > 0 ? 'up' : 'down'}`} aria-label={same ? 'igual' : diff! > 0 ? 'mejor' : 'peor'}>{same ? '=' : diff! > 0 ? '▲' : '▼'}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>
    </div>
  );
}
