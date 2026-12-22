import { todayKey, weekStart, addDays, shortDate } from '../core/model';
import { useData } from '../core/store';
import { streaks, totalXP, levelInfo, weeklyProgress, achievements } from '../core/stats';
import { Header } from '../core/ui';
import { levelName } from './profile';
import { HeartIcon, PawIcon } from './art';

const POST_COLORS = ['#F4A3B5', '#F3B47A', '#B8A4E0', '#9DCBB0', '#8FB3D9'];

export function Achievements({ goSettings }: { goSettings: () => void }) {
  const data = useData();
  const today = todayKey();
  const st = streaks(data, today);
  const lv = levelInfo(totalXP(data));
  const weekly = weeklyProgress(data, today);
  const ach = achievements(data, today);
  const doneCount = ach.filter((a) => a.done).length;
  const metCount = weekly.filter((w) => w.met).length;
  const ws = weekStart(today);

  return (
    <div class="app">
      <Header title="Tus logros" onSync={goSettings} />

      <section class="card">
        <div class="level">
          <div class="badge" aria-hidden="true">
            <svg viewBox="0 0 100 100" width="88" height="88">
              {[0, 72, 144, 216, 288].map((r) => <ellipse key={r} cx="50" cy="26" rx="17" ry="24" fill="#F7C1CE" transform={`rotate(${r} 50 50)`} />)}
              <circle cx="50" cy="50" r="22" fill="#F3B47A" />
            </svg>
            <b>{lv.level}</b>
          </div>
          <div class="info">
            <h2 class="h2">Nivel {lv.level} · {levelName(lv.level)}</h2>
            <div class="track"><div style={{ width: `${Math.round(lv.pct * 100)}%` }} /></div>
            <span class="sub"><b>{lv.xp - lv.base}</b> de {lv.next - lv.base} huellitas para el nivel {lv.level + 1}</span>
            <span class="sub">Tu jardín crece con todas las huellitas que vas sumando. Nunca se pierden.</span>
          </div>
        </div>
      </section>

      <section class="card">
        <h2 class="h2">Días con mimos</h2>
        <div class="stats3">
          <div class="stat"><b>{st.current}</b><span>seguidos ahora</span></div>
          <div class="stat"><b>{st.best}</b><span>tu récord</span></div>
          <div class="stat"><b>{st.wildcardUsed ? 'Usado' : 'Listo'}</b><span>comodín de la semana</span></div>
        </div>
        <p class="hint">Un día cuenta si llegas a <b>{data.config.threshold}</b> huellitas. Puedes fallar un día por semana sin perder la racha, pero nunca dos seguidos.</p>
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">Objetivos de la semana</h2><span class="sub">{shortDate(ws)} – {shortDate(addDays(ws, 6))}</span></div>
        {weekly.length ? <p class="hint">Llevas <b>{metCount}</b> de {weekly.length} cumplidos.</p> : null}
        {weekly.length ? weekly.map((w) => (
          <div class="goalrow" key={w.goal.id}>
            <div class="row"><span>{w.met ? <><HeartIcon size={14} /> </> : null}{w.habit && w.habit.options.length === 2 ? w.habit.label : w.label}</span><b>{w.count}/{w.times}</b></div>
            <div class="track"><div class={w.met ? 'met' : ''} style={{ width: `${Math.min(100, (w.count / w.times) * 100)}%` }} /></div>
          </div>
        )) : <p class="hint">Puedes añadir objetivos semanales en Ajustes.</p>}
      </section>

      <section class="card">
        <div class="card-head"><h2 class="h2">Postales</h2><span class="sub"><b>{doneCount}</b> de {ach.length}</span></div>
        <div class="medals">
          {ach.map((a, i) => (
            <div class={`medal ${a.done ? 'done' : 'locked'}`} key={a.id}>
              <span class="stamp" style={{ background: a.done ? POST_COLORS[i % POST_COLORS.length] : '#EFE7EC' }}>
                {a.done ? <PawIcon size={22} /> : <PawIcon size={22} fill="#CDBFC8" />}
              </span>
              <b>{a.title}</b>
              <span>{a.desc}</span>
              {!a.done && a.target > 1 ? (
                <>
                  <div class="track thin"><div style={{ width: `${(a.current / a.target) * 100}%` }} /></div>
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
