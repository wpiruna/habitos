// Rachas, experiencia, objetivos semanales y logros.
import {
  Data, Day, Config, Habit, dayScore, addDays, weekStart, todayKey, optionLabelForMin, AEROBIC_ID, rangeKeys, diffDays,
} from './model';

export function firstKey(data: Data): string | null {
  let first: string | null = null;
  for (const k of Object.keys(data.days)) {
    const d = data.days[k];
    if (!d || (!Object.keys(d.h).length && d.weight == null && !d.goals?.length)) continue;
    if (!first || k < first) first = k;
  }
  return first;
}

export const isDone = (d: Day | undefined, c: Config) => !!d && dayScore(d, c) >= c.threshold;

/**
 * Racha actual y récord. Un día cuenta si su nota llega al umbral.
 * Comodín: puedes fallar 1 día por semana (lunes-domingo) sin romper la racha,
 * pero nunca dos días seguidos. Hoy no rompe la racha mientras está en curso.
 */
export function streaks(data: Data, today = todayKey()) {
  const first = firstKey(data);
  const usedWeeks = new Set<string>();
  let cur = 0;
  let best = 0;
  let lastMiss = false;
  if (first && first <= today) {
    for (let k = first; k <= today; k = addDays(k, 1)) {
      if (isDone(data.days[k], data.config)) {
        cur++;
        best = Math.max(best, cur);
        lastMiss = false;
      } else if (k === today) {
        // el día de hoy aún está en juego
      } else if (cur > 0 && !lastMiss && !usedWeeks.has(weekStart(k))) {
        usedWeeks.add(weekStart(k));
        lastMiss = true;
      } else {
        cur = 0;
        lastMiss = false;
      }
    }
  }
  return { current: cur, best, wildcardUsed: usedWeeks.has(weekStart(today)) };
}

export function totalXP(data: Data): number {
  let xp = 0;
  for (const k of Object.keys(data.days)) xp += dayScore(data.days[k], data.config);
  return xp;
}

/** Nivel L empieza en 50·(L−1)·L puntos de experiencia (100, 300, 600…). */
export function levelInfo(xp: number) {
  let level = 1;
  while (50 * level * (level + 1) <= xp) level++;
  const base = 50 * (level - 1) * level;
  const next = 50 * level * (level + 1);
  return { level, xp, base, next, pct: (xp - base) / (next - base) };
}

export function goalLabel(habit: Habit, minPts: number) {
  const name = habit.label.replace(/\s*\(.*\)/, '');
  const top = Math.max(...habit.options.map((o) => o.pts));
  return `${name}: ${optionLabelForMin(habit, minPts)}${minPts < top ? ' o más' : ''}`;
}

export function weeklyProgress(data: Data, anyDayInWeek: string) {
  const start = weekStart(anyDayInWeek);
  const keys = rangeKeys(addDays(start, 6), 7);
  return data.config.weeklyGoals.map((g) => {
    const habit = data.config.habits.find((h) => h.id === g.habit);
    const count = keys.filter((k) => (data.days[k]?.h[g.habit]?.p ?? -1) >= g.minPts).length;
    return {
      goal: g,
      habit,
      label: habit ? goalLabel(habit, g.minPts) : '(hábito eliminado)',
      count,
      times: g.times,
      met: count >= g.times,
    };
  });
}

// ---------- Logros ----------

type Ctx = { data: Data; today: string; first: string | null; best: number; level: number };
export type Achievement = { id: string; title: string; desc: string; target: number; value: (c: Ctx) => number };

const pts = (d: Day | undefined, id: string) => d?.h[id]?.p ?? -1;

function eachDay(ctx: Ctx, fn: (d: Day | undefined, k: string) => void) {
  if (!ctx.first) return;
  for (let k = ctx.first; k <= ctx.today; k = addDays(k, 1)) fn(ctx.data.days[k], k);
}
function maxRun(ctx: Ctx, pred: (d: Day | undefined) => boolean) {
  let cur = 0, best = 0;
  eachDay(ctx, (d) => { cur = pred(d) ? cur + 1 : 0; best = Math.max(best, cur); });
  return best;
}
function count(ctx: Ctx, pred: (d: Day | undefined) => boolean) {
  let n = 0;
  eachDay(ctx, (d) => { if (pred(d)) n++; });
  return n;
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primer', title: 'Primer paso', desc: 'Registra tu primer día', target: 1, value: (c) => (c.first ? 1 : 0) },
  { id: 'racha7', title: 'Constancia', desc: '7 días de racha', target: 7, value: (c) => c.best },
  { id: 'racha30', title: 'Disciplina de hierro', desc: '30 días de racha', target: 30, value: (c) => c.best },
  { id: 'racha100', title: 'Imparable', desc: '100 días de racha', target: 100, value: (c) => c.best },
  { id: 'racha365', title: 'Leyenda viva', desc: '365 días de racha', target: 365, value: (c) => c.best },
  { id: 'legend', title: 'Despertar legendario', desc: 'Un día con 90 o más', target: 1, value: (c) => count(c, (d) => dayScore(d, c.data.config) >= 90) },
  { id: 'legend10', title: 'Poder desbordado', desc: '10 días con 90 o más', target: 10, value: (c) => count(c, (d) => dayScore(d, c.data.config) >= 90) },
  { id: 'perfect', title: 'Día perfecto', desc: 'Un día con 100 puntos', target: 1, value: (c) => count(c, (d) => dayScore(d, c.data.config) >= 100) },
  { id: 'madrug', title: 'Madrugador', desc: '5 días seguidos en pie a las 8 o antes', target: 5, value: (c) => maxRun(c, (d) => pts(d, 'mad') >= 7) },
  { id: 'alba', title: 'Antes que el sol', desc: '20 días levantándote antes de las 7', target: 20, value: (c) => count(c, (d) => pts(d, 'mad') >= 10) },
  { id: 'ayuno', title: 'Ayuno de acero', desc: '7 días seguidos con 15 h o más de ayuno', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'ayu') >= 7) },
  { id: 'azucar', title: 'Cero azúcar', desc: '14 días seguidos sin azúcar', target: 14, value: (c) => maxRun(c, (d) => pts(d, 'azu') >= 10) },
  { id: 'alcohol', title: 'Semana limpia', desc: '7 días seguidos sin alcohol', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'alc') >= 10) },
  { id: 'lector', title: 'Mente afilada', desc: '30 días leyendo 15 minutos o más', target: 30, value: (c) => count(c, (d) => pts(d, 'lec') >= 6) },
  { id: 'fuerza', title: 'Fuerza bruta', desc: '50 sesiones de fuerza', target: 50, value: (c) => count(c, (d) => pts(d, 'fue') >= 10) },
  { id: 'cardio', title: 'Motor incansable', desc: '1.000 minutos de aeróbico', target: 1000, value: (c) => { let m = 0; eachDay(c, (d) => { m += d?.h[AEROBIC_ID]?.v ?? 0; }); return m; } },
  { id: 'semana', title: 'Semana redonda', desc: 'Cumple todos los objetivos de una semana', target: 1, value: (c) => {
    if (!c.first || !c.data.config.weeklyGoals.length) return 0;
    let n = 0;
    for (let w = weekStart(c.first); w <= c.today; w = addDays(w, 7)) {
      if (weeklyProgress(c.data, w).every((p) => p.met)) n++;
    }
    return n;
  } },
  { id: 'nivel10', title: 'Nivel 10', desc: 'Alcanza el nivel 10', target: 10, value: (c) => c.level },
  { id: 'nivel25', title: 'Nivel 25', desc: 'Alcanza el nivel 25', target: 25, value: (c) => c.level },
];

export function achievements(data: Data, today = todayKey()) {
  const ctx: Ctx = { data, today, first: firstKey(data), best: streaks(data, today).best, level: levelInfo(totalXP(data)).level };
  return ACHIEVEMENTS.map((a) => {
    const v = a.value(ctx);
    return { ...a, current: Math.min(v, a.target), done: v >= a.target };
  });
}

/** Media de puntos por hábito en un tramo de días (solo días registrados). */
export function habitAverage(data: Data, habitId: string, keys: string[]) {
  const vals = keys.map((k) => data.days[k]?.h[habitId]?.p).filter((x): x is number => typeof x === 'number');
  return vals.length ? vals.reduce((a, b) => a + b, 0) / vals.length : null;
}

export function daysSince(first: string | null, today = todayKey()) {
  return first ? diffDays(first, today) + 1 : 0;
}
