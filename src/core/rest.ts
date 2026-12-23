// Descanso entre entrenamientos: lo que conviene no repetir a diario deja de puntuar mientras toca descansar,
// y su peso se reparte solo entre los demás hábitos (la nota es siempre sobre 100).
import { Data, Entry, Habit, Rest, activeHabits, addDays, dateOf, dayParts, dayScore, goalHit } from './model';

/** ¿Se hizo? Cualquier opción por encima de la peor («No»). */
export function trained(h: Habit, e: Entry | undefined): boolean {
  if (!e) return false;
  const p = (h.multi ? undefined : h.options.find((o) => o.id === e.o)?.pts) ?? e.p;
  return p > Math.min(...h.options.map((o) => o.pts));
}

// Días anteriores que hay que mirar: los dos últimos y los de esa semana desde el lunes
const cache = new Map<string, { d1: string; d2: string; week: string[] }>();
function before(k: string) {
  let r = cache.get(k);
  if (!r) {
    const n = (dateOf(k).getDay() + 6) % 7;
    r = { d1: addDays(k, -1), d2: addDays(k, -2), week: Array.from({ length: n }, (_, i) => addDays(k, i - n)) };
    cache.set(k, r);
  }
  return r;
}

/**
 * Descanso de cada hábito ese día (solo los que lo tienen y hoy no valen lo normal):
 * - hecho ayer: vale 0; hecho anteayer: la mitad; después, entero;
 * - con sus objetivos de la semana ya cumplidos: no hacerlo no resta, y hacerlo suma lo que valga.
 * Solo mira hacia atrás: lo que hagas después no cambia un día pasado.
 */
export function restOn(data: Data, k: string): Map<string, Rest> {
  const out = new Map<string, Rest>();
  for (const h of activeHabits(data.config)) {
    if (!h.rest || h.bonus) continue;
    const { d1, d2, week } = before(k);
    const w = trained(h, data.days[d1]?.h[h.id]) ? 0 : trained(h, data.days[d2]?.h[h.id]) ? 0.5 : 1;
    const goals = data.config.weeklyGoals.filter((g) => g.habit === h.id);
    const free = goals.length > 0 && goals.every((g) => week.filter((x) => goalHit(h, g, data.days[x])).length >= g.times);
    if (w < 1 || free) out.set(h.id, { w, free });
  }
  return out;
}

/** Nota de un día teniendo en cuenta los descansos. */
export const scoreOn = (data: Data, k: string) => (data.days[k] ? dayScore(data.days[k], data.config, restOn(data, k)) : 0);

/** Reparto de ese día: por cuánto se multiplica cada punto y cuántos puntos se han repartido. */
export function shareOn(data: Data, k: string): { x: number; pts: number } {
  const day = data.days[k];
  if (day?.s != null) return { x: 1, pts: 0 };
  const { max, full } = dayParts(day, data.config, restOn(data, k));
  return max > 0 ? { x: full / max, pts: full - max } : { x: 1, pts: 0 };
}
