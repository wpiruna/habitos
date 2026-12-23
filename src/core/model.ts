// Modelo de datos y cálculo de puntuaciones, común a todas las apps.
// Lo propio de cada app (hábitos por defecto, secciones, migraciones) está en su perfil.
import { profile } from './profile';
import { Todo, cleanTodos } from './todos';

/** `x`: en hábitos de selección múltiple, opción excluyente (p. ej. «Nada»): al marcarla se quitan las demás y viceversa. */
export type Option = { id: string; label: string; pts: number; v?: number; x?: boolean };
export type Habit = {
  id: string;
  label: string;
  /** Sección (id de uno de los grupos de la app). */
  group: string;
  options: Option[];
  active: boolean;
  builtin?: boolean;
  /** Se pueden marcar varias opciones; los puntos se suman. */
  multi?: boolean;
  /** Aclaración que se muestra bajo el nombre. */
  hint?: string;
  /**
   * Plus: sus puntos se suman directamente a la nota, sin contar en el máximo.
   * Si no se hace, no resta: el día perfecto (100) se logra sin él.
   */
  bonus?: boolean;
  /** Pide descanso: al día siguiente de hacerlo no puntúa y a los dos días vale la mitad (ver rest.ts). */
  rest?: boolean;
};
/** Descanso de un hábito un día: cuánto vale (0–1) y si no hacerlo no resta. */
export type Rest = { w: number; free: boolean };
/** Lo que se registra de un hábito en un día: opción elegida, sus puntos y (si aplica) su valor numérico. */
export type Entry = { o: string; p: number; v?: number };
export type Goal = { id: string; text: string; done: boolean };
export type Day = {
  h: Record<string, Entry>;
  acts?: string[];
  weight?: number;
  bp?: { s: number; d: number };
  goals?: Goal[];
  note?: string;
  /** Nota que tuvo el día con un baremo anterior: se respeta mientras no se cambie lo marcado. */
  s?: number;
  /** Última modificación (ms). Se usa para fusionar entre dispositivos. */
  u: number;
};
/** `opt`: cuenta solo los días con esa opción (para opciones que empatan a puntos, p. ej. Sí 0 / No 0). */
export type WeeklyGoal = { id: string; habit: string; minPts: number; times: number; opt?: string };
export type Config = {
  habits: Habit[];
  activities: string[];
  weeklyGoals: WeeklyGoal[];
  weightGoal?: number;
  /** Nombre que aparece en la cabecera. */
  name?: string;
  /** Puntuación mínima para que un día cuente para la racha. */
  threshold: number;
  /** Versión del esquema de hábitos, para migrar configuraciones antiguas. */
  cv?: number;
  u: number;
};
export type Data = { v: 1; config: Config; days: Record<string, Day>; /** Lista de pendientes (solo en las apps que la tienen). */ todos?: Todo[] };

export const AEROBIC_ID = 'aer';

export const defaultConfig = () => profile().defaultConfig();
export const groups = () => profile().groups;

/** Lleva una configuración guardada al esquema actual de la app. */
export function migrateConfig(c: Config): Config {
  const p = profile();
  if ((c.cv ?? 1) >= p.configVersion) return c;
  return p.migrateConfig ? p.migrateConfig(c) : { ...c, cv: p.configVersion };
}

export function emptyData(): Data {
  return { v: 1, config: defaultConfig(), days: {} };
}

const num = (x: unknown) => (typeof x === 'number' && Number.isFinite(x) ? x : undefined);

/** Deja un día solo con campos válidos: una copia dañada no debe romper la app. */
function cleanDay(input: any): Day {
  const d = input && typeof input === 'object' ? input : {};
  const h: Record<string, Entry> = {};
  if (d.h && typeof d.h === 'object') {
    for (const [id, e] of Object.entries<any>(d.h)) {
      if (!e || typeof e.o !== 'string' || num(e.p) == null) continue;
      h[id] = num(e.v) != null ? { o: e.o, p: e.p, v: e.v } : { o: e.o, p: e.p };
    }
  }
  const out: Day = { h, u: num(d.u) ?? 0 };
  if (Array.isArray(d.acts)) { const a = d.acts.filter((x: unknown) => typeof x === 'string'); if (a.length) out.acts = a; }
  if ((num(d.weight) ?? 0) > 0) out.weight = d.weight;
  if (d.bp && (num(d.bp.s) ?? 0) > 0 && (num(d.bp.d) ?? 0) > 0) out.bp = { s: d.bp.s, d: d.bp.d };
  if (Array.isArray(d.goals)) {
    const g = d.goals.filter((x: any) => x && typeof x.text === 'string').map((x: any) => ({ id: typeof x.id === 'string' ? x.id : newId('g'), text: x.text, done: !!x.done }));
    if (g.length) out.goals = g;
  }
  if (typeof d.note === 'string' && d.note) out.note = d.note;
  if (num(d.s) != null) out.s = d.s;
  return out;
}

/** Completa datos antiguos o importados con los campos que falten. */
export function normalizeData(input: any): Data {
  const p = profile();
  const def = defaultConfig();
  const c = (input && input.config) || {};
  // Hábitos válidos: con id, nombre y al menos una opción con puntos (sección desconocida → la de reserva)
  const okGroup = (g: unknown) => p.groups.some((x) => x.id === g);
  const habitsIn: Habit[] = Array.isArray(c.habits) ? c.habits.filter((h: any) => h && typeof h.id === 'string' && typeof h.label === 'string' && Array.isArray(h.options))
    .map((h: any) => ({ ...h, group: okGroup(h.group) ? h.group : p.fallbackGroup, active: h.active !== false,
      options: h.options.filter((o: any) => o && typeof o.id === 'string' && typeof o.label === 'string' && Number.isFinite(o.pts)) }))
    .filter((h: Habit) => h.options.length >= 1) : [];
  const hasHabits = habitsIn.length > 0;
  const config: Config = {
    habits: hasHabits ? habitsIn : def.habits,
    activities: Array.isArray(c.activities) ? c.activities.filter((a: unknown) => typeof a === 'string' && a.trim()) : def.activities,
    weeklyGoals: Array.isArray(c.weeklyGoals)
      ? c.weeklyGoals.filter((g: any) => g && typeof g.id === 'string' && typeof g.habit === 'string' && Number.isFinite(g.minPts) && Number.isFinite(g.times))
      : def.weeklyGoals,
    weightGoal: typeof c.weightGoal === 'number' && c.weightGoal > 0 ? c.weightGoal : undefined,
    name: typeof c.name === 'string' && c.name.trim() ? c.name.trim().slice(0, 24) : undefined,
    threshold: typeof c.threshold === 'number' && c.threshold > 0 && c.threshold <= 100 ? c.threshold : def.threshold,
    cv: hasHabits ? (typeof c.cv === 'number' ? c.cv : 1) : p.configVersion,
    u: typeof c.u === 'number' ? c.u : 0,
  };
  const days: Record<string, Day> = {};
  const src = (input && input.days) || {};
  for (const k of Object.keys(src)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    days[k] = cleanDay(src[k]);
  }
  const migratedConfig = migrateConfig(config);
  if ((config.cv ?? 1) < p.configVersion) p.migrateDays?.(config.cv ?? 1, migratedConfig, days, config);
  const todos = cleanTodos(input?.todos);
  return { v: 1, config: migratedConfig, days, ...(todos.length ? { todos } : {}) };
}

// ---------- Puntuación ----------

export const activeHabits = (c: Config) => c.habits.filter((h) => h.active);
export const maxPts = (h: Habit) => (h.multi
  ? Math.max(h.options.filter((o) => !o.x).reduce((s, o) => s + o.pts, 0), ...h.options.filter((o) => o.x).map((o) => o.pts))
  : h.options.reduce((m, o) => Math.max(m, o.pts), 0));

/** ¿Está marcada esta opción en lo registrado? (en hábitos múltiples, `o` lleva los ids separados por comas) */
export const isPicked = (h: Habit, e: Entry | undefined, optionId: string) =>
  !!e && (h.multi ? e.o.split(',').includes(optionId) : e.o === optionId);

/** Nuevo registro de un hábito al tocar una opción (o undefined si queda sin marcar). */
export function toggleOption(h: Habit, e: Entry | undefined, o: Option): Entry | undefined {
  if (h.multi) {
    const cur = new Set(e ? e.o.split(',').filter(Boolean) : []);
    if (cur.has(o.id)) cur.delete(o.id);
    else {
      // Una opción excluyente («Nada») va sola; marcar otra la quita
      if (o.x) cur.clear();
      else h.options.forEach((x) => { if (x.x) cur.delete(x.id); });
      cur.add(o.id);
    }
    const sel = h.options.filter((x) => cur.has(x.id));
    return sel.length ? { o: sel.map((x) => x.id).join(','), p: sel.reduce((s, x) => s + x.pts, 0) } : undefined;
  }
  if (e?.o === o.id) return undefined;
  return o.v != null ? { o: o.id, p: o.pts, v: o.v } : { o: o.id, p: o.pts };
}

/** Registros que se rellenan solos al marcar otro hábito (según la app). */
export function linkedEntries(c: Config, h: Habit, e: Entry | undefined): Record<string, Entry> {
  return profile().linkedEntries?.(c, h, e) ?? {};
}

/** Texto de lo elegido, para exportaciones. */
export const entryLabel = (h: Habit, e: Entry) =>
  e.o.split(',').map((id) => h.options.find((x) => x.id === id)?.label ?? id).join(' + ');

/** Puntos de un registro según las opciones actuales del hábito (si alguna ya no existe, los que se guardaron). */
export function entryPoints(h: Habit, e: Entry): number {
  const ids = h.multi ? e.o.split(',') : [e.o];
  let total = 0;
  for (const id of ids) {
    const o = h.options.find((x) => x.id === id);
    if (!o) return e.p;
    total += o.pts;
  }
  return total;
}

/** Puntos extra del día por hábitos «plus»: se suman tal cual a la nota. */
export function dayBonus(day: Day | undefined, c: Config): number {
  if (!day) return 0;
  let bonus = 0;
  for (const h of activeHabits(c)) {
    if (!h.bonus) continue;
    const e = day.h[h.id];
    if (e) bonus += Math.min(entryPoints(h, e), maxPts(h));
  }
  return bonus;
}

/** Puntos del día sin los plus: los conseguidos, los posibles ese día y los de un día sin descansos. */
export function dayParts(day: Day | undefined, c: Config, rest?: Map<string, Rest>) {
  let sum = 0;
  let max = 0;
  let full = 0;
  for (const h of activeHabits(c)) {
    if (h.bonus) continue;
    const m = maxPts(h);
    const e = day?.h[h.id];
    const p = e ? Math.min(e.p, m) : 0;
    const r = rest?.get(h.id);
    const w = r?.w ?? 1;
    full += m;
    sum += w * p;
    // Con el objetivo de la semana cumplido solo cuenta lo que se haga: nunca resta
    max += w * (r?.free ? p : m);
  }
  return { sum, max, full };
}

/**
 * Nota del día: 0–100 con los hábitos normales (los sin marcar cuentan 0, así crece a medida
 * que registras) más los puntos «plus» encima. Un día perfecto es 100; con plus puede pasar de 100.
 * Las opciones con puntos negativos restan, pero la nota nunca baja de 0.
 * Los hábitos en descanso (`rest`) pesan menos y los demás ganan ese peso. Para la nota de un día, usa `scoreOn`.
 */
export function dayScore(day: Day | undefined, c: Config, rest?: Map<string, Rest>): number {
  if (!day) return 0;
  if (day.s != null) return day.s;
  const { sum, max } = dayParts(day, c, rest);
  return Math.max(0, Math.round((max ? (sum / max) * 100 : 0) + dayBonus(day, c)));
}

/** Nota máxima posible (100 + todos los plus). */
export const maxScore = (c: Config) => 100 + activeHabits(c).filter((h) => h.bonus).reduce((s, h) => s + maxPts(h), 0);

export function filledCount(day: Day | undefined, c: Config): number {
  if (!day) return 0;
  return activeHabits(c).filter((h) => day.h[h.id]).length;
}

/** ¿Cumple este día el objetivo? */
export function goalHit(habit: Habit | undefined, g: WeeklyGoal, d: Day | undefined) {
  const e = d?.h[g.habit];
  if (!e) return false;
  return g.opt && habit ? isPicked(habit, e, g.opt) : e.p >= g.minPts;
}

/** Puntos con signo: +4, 0, −20. */
export const signed = (n: number) => (n > 0 ? `+${n}` : n < 0 ? `−${-n}` : '0');

/** Nivel de un objetivo semanal al elegir una opción; si empata a puntos con otra, solo vale esa. */
export function goalLevel(h: Habit, optionId?: string): { minPts: number; opt?: string } {
  const o = h.options.find((x) => x.id === optionId) ?? h.options.filter((x) => x.pts === maxPts(h)).pop() ?? h.options[0];
  return h.options.some((x) => x.id !== o.id && x.pts === o.pts) ? { minPts: o.pts, opt: o.id } : { minPts: o.pts };
}

export function optionLabelForMin(h: Habit | undefined, minPts: number): string {
  if (!h) return '';
  const sorted = [...h.options].sort((a, b) => a.pts - b.pts);
  const o = sorted.find((x) => x.pts >= minPts);
  return o ? o.label : '';
}

export function newId(prefix = 'id'): string {
  return prefix + '-' + Math.random().toString(36).slice(2, 8) + Date.now().toString(36).slice(-3);
}

// ---------- Fechas (claves locales AAAA-MM-DD) ----------

const pad = (n: number) => String(n).padStart(2, '0');
export const keyOf = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const todayKey = () => keyOf(new Date());
export function dateOf(k: string): Date {
  const [y, m, d] = k.split('-').map(Number);
  return new Date(y, m - 1, d, 12);
}
export function addDays(k: string, n: number): string {
  const d = dateOf(k);
  d.setDate(d.getDate() + n);
  return keyOf(d);
}
export const weekStart = (k: string) => addDays(k, -((dateOf(k).getDay() + 6) % 7));
export const diffDays = (a: string, b: string) => Math.round((dateOf(b).getTime() - dateOf(a).getTime()) / 864e5);
export function isoWeek(k: string): number {
  const d = dateOf(k);
  const t = new Date(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()));
  const day = t.getUTCDay() || 7;
  t.setUTCDate(t.getUTCDate() + 4 - day);
  const y0 = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  return Math.ceil(((t.getTime() - y0.getTime()) / 864e5 + 1) / 7);
}
export function rangeKeys(end: string, n: number): string[] {
  const out: string[] = [];
  for (let i = n - 1; i >= 0; i--) out.push(addDays(end, -i));
  return out;
}

const fmtLong = new Intl.DateTimeFormat('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
const fmtShort = new Intl.DateTimeFormat('es-ES', { day: 'numeric', month: 'short' });
export const longDate = (k: string) => { const s = fmtLong.format(dateOf(k)); return s.charAt(0).toUpperCase() + s.slice(1); };
export const shortDate = (k: string) => fmtShort.format(dateOf(k)).replace('.', '');
export const DAY_LETTERS = ['L', 'M', 'X', 'J', 'V', 'S', 'D'];
