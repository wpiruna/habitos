import { todayKey, weekStart, addDays, shortDate } from '../core/model';
import { useData } from '../core/store';
import { streaks, totalXP, levelInfo, weeklyProgress, achievements } from '../core/stats';
import { Header, IconMedal, IconFlame } from '../core/ui';

export function Achievements({ goSettings }: { goSettings: () => void }) {
  const data = useData();
  const today = todayKey();
  const st = streaks(data, today);
  const lv = levelInfo(totalXP(data));
  const weekly = weeklyProgress(data, today);
  const ach = achievements(data, today);
  const doneCount = ach.filter((a) => a.done).length;
  const ws = weekStart(today);

  return (
    <div class="app">
      <Header title="LOGROS" onSync={goSettings} />

      <section class="card">
        <div class="level">
          <div class="badge"><b>{lv.level}</b></div>
          <div class="info">
            <h2 class="h2" style={{ fontSize: '26px' }}>NIVEL {lv.level}</h2>
            <div class="track"><div style={{ width: `${Math.round(lv.pct * 100)}%`, background: 'var(--orange)' }} /></div>
            <span class="sub"><b>{lv.xp - lv.base}</b> / {lv.next - lv.base} de experiencia para el nivel {lv.level + 1}</span>
            <span class="sub">Cada día suma su nota a tu experiencia. Nunca se pierde.</span>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="h2">RACHA</h2>
        <div class="stats3">
          <div class="stat"><b style={{ display: 'flex', alignItems: 'center', gap: '4px' }}><IconFlame />{st.current}</b><span>días seguidos</span></div>
          <div class="stat"><b style={{ color: 'var(--gold)' }}>{st.best}</b><span>tu récord</span></div>
          <div class="stat"><b style={{ color: st.wildcardUsed ? 'var(--muted)' : 'var(--green)' }}>{st.wildcardUsed ? 'USADO' : 'LISTO'}</b><span>comodín semanal</span></div>
        </div>
        <p class="hint">Un día cuenta si llegas a <b>{data.config.threshold}</b> puntos. Tienes un comodín por semana para fallar un día sin perder la racha, pero nunca dos días seguidos.</p>
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">OBJETIVOS DE LA SEMANA</h2><span class="sub">{shortDate(ws)} – {shortDate(addDays(ws, 6))}</span></div>
        {weekly.length ? weekly.map((w) => (
          <div class="goalrow" key={w.goal.id}>
            <div class="row"><span>{w.met ? '✓ ' : ''}{w.label}</span><b style={{ color: w.met ? 'var(--green)' : 'var(--soft)' }}>{w.count}/{w.times}</b></div>
            <div class="track"><div style={{ width: `${Math.min(100, (w.count / w.times) * 100)}%`, background: w.met ? 'var(--green)' : 'var(--orange)' }} /></div>
          </div>
        )) : <p class="hint">Añade objetivos semanales en Ajustes.</p>}
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">MEDALLAS</h2><span class="sub"><b>{doneCount}</b> de {ach.length}</span></div>
        <div class="medals">
          {ach.map((a) => (
            <div class={`medal ${a.done ? 'done' : 'locked'}`} key={a.id}>
              <IconMedal color={a.done ? '#FFC93C' : '#56608A'} />
              <b>{a.title}</b>
              <span>{a.desc}</span>
              {!a.done && a.target > 1 ? (
                <>
                  <div class="track" style={{ height: '6px' }}><div style={{ width: `${(a.current / a.target) * 100}%`, background: 'var(--blue)' }} /></div>
                  <span>{a.current.toLocaleString('es-ES')} / {a.target.toLocaleString('es-ES')}</span>
                </>
              ) : null}
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
