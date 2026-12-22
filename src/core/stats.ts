// Rachas, experiencia, objetivos semanales y logros.
import {
  Data, Day, Config, Habit, WeeklyGoal, isPicked, dayScore, addDays, weekStart, todayKey, optionLabelForMin, rangeKeys, diffDays,
} from './model';
import { profile } from './profile';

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

/** ¿Cumple este día el objetivo? */
export function goalHit(habit: Habit | undefined, g: WeeklyGoal, d: Day | undefined) {
  const e = d?.h[g.habit];
  if (!e) return false;
  return g.opt && habit ? isPicked(habit, e, g.opt) : e.p >= g.minPts;
}

export function goalLabel(habit: Habit, minPts: number, opt?: string) {
  const name = habit.label.replace(/\s*\(.*\)/, '');
  const only = opt && habit.options.find((o) => o.id === opt);
  if (only) return `${name}: ${only.label}`;
  const top = Math.max(...habit.options.map((o) => o.pts));
  return `${name}: ${optionLabelForMin(habit, minPts)}${minPts < top ? profile().goalSuffix ?? ' o más' : ''}`;
}

export function weeklyProgress(data: Data, anyDayInWeek: string) {
  const start = weekStart(anyDayInWeek);
  const keys = rangeKeys(addDays(start, 6), 7);
  return data.config.weeklyGoals.map((g) => {
    const habit = data.config.habits.find((h) => h.id === g.habit);
    const count = keys.filter((k) => goalHit(habit, g, data.days[k])).length;
    return {
      goal: g,
      habit,
      label: habit ? goalLabel(habit, g.minPts, g.opt) : '(hábito eliminado)',
      count,
      times: g.times,
      met: count >= g.times,
    };
  });
}

// ---------- Logros ----------

export type Ctx = { data: Data; today: string; first: string | null; best: number; level: number };
export type Achievement = { id: string; title: string; desc: string; target: number; value: (c: Ctx) => number };

export const pts = (d: Day | undefined, id: string) => d?.h[id]?.p ?? -1;

export function eachDay(ctx: Ctx, fn: (d: Day | undefined, k: string) => void) {
  if (!ctx.first) return;
  for (let k = ctx.first; k <= ctx.today; k = addDays(k, 1)) fn(ctx.data.days[k], k);
}
export function maxRun(ctx: Ctx, pred: (d: Day | undefined) => boolean) {
  let cur = 0, best = 0;
  eachDay(ctx, (d) => { cur = pred(d) ? cur + 1 : 0; best = Math.max(best, cur); });
  return best;
}
export function count(ctx: Ctx, pred: (d: Day | undefined) => boolean) {
  let n = 0;
  eachDay(ctx, (d) => { if (pred(d)) n++; });
  return n;
}

export function achievements(data: Data, today = todayKey()) {
  const ctx: Ctx = { data, today, first: firstKey(data), best: streaks(data, today).best, level: levelInfo(totalXP(data)).level };
  return profile().achievements.map((a) => {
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
