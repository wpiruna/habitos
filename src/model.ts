// Modelo de datos, configuración por defecto y cálculo de puntuaciones.

/** `x`: en hábitos de selección múltiple, opción excluyente (p. ej. «Nada»): al marcarla se quitan las demás y viceversa. */
export type Option = { id: string; label: string; pts: number; v?: number; x?: boolean };
export type GroupId = 'despertar' | 'combustible' | 'mente' | 'entrenamiento';
export type Habit = {
  id: string;
  label: string;
  group: GroupId;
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
};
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
  /** Última modificación (ms). Se usa para fusionar entre dispositivos. */
  u: number;
};
export type WeeklyGoal = { id: string; habit: string; minPts: number; times: number };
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
export type Data = { v: 1; config: Config; days: Record<string, Day> };

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'despertar', label: 'Ritmos circadianos' },
  { id: 'combustible', label: 'Alimentación' },
  { id: 'mente', label: 'Mente' },
  { id: 'entrenamiento', label: 'Entrenamiento' },
];

export const AEROBIC_ID = 'aer';

const food = (): Option[] => [
  { id: 'nada', label: 'Nada', pts: 10 },
  { id: 'poco', label: 'Poco', pts: 7 },
  { id: 'moderado', label: 'Moder.', pts: 4 },
  { id: 'mucho', label: 'Mucho', pts: 1 },
];
const yesNo = (): Option[] => [
  { id: 'no', label: 'No', pts: 1 },
  { id: 'si', label: 'Sí', pts: 10 },
];

const SOL_HINT = 'Plus: suma hasta 6 puntos extra a tu nota. Si no hay sol, no pierdes nada';
const SOLM_HINT = 'Plus: hasta 4 puntos extra. Puedes marcar varios: cada tramo suma';

export function defaultConfig(): Config {
  return {
    habits: [
      { id: 'mad', label: 'Madrugar', group: 'despertar', active: true, builtin: true, options: [
        { id: 'lt7', label: '<7h', pts: 10 },
        { id: '7-8', label: '7–8', pts: 7 },
        { id: '8-9', label: '8–9', pts: 5 },
        { id: '9-10', label: '9–10', pts: 3 },
        { id: 'gt10', label: '>10', pts: 1 },
      ] },
      { id: 'aco', label: 'Acostarse', group: 'despertar', active: true, builtin: true, hint: 'La hora a la que te acuestas esa noche', options: [
        { id: 'lt22', label: '<22h', pts: 10 },
        { id: '22-23', label: '22–23', pts: 7 },
        { id: '23-24', label: '23–00', pts: 4 },
        { id: 'gt24', label: '>00h', pts: 1 },
      ] },
      { id: 'sol', label: 'Sol: tiempo', group: 'despertar', active: true, builtin: true, bonus: true, hint: SOL_HINT, options: [
        { id: 'nada', label: 'Nada', pts: 0 },
        { id: '15-45', label: '15–45′', pts: 2 },
        { id: '45-90', label: '45–90′', pts: 4 },
        { id: 'gt90', label: '>90′', pts: 6 },
      ] },
      { id: 'solm', label: 'Sol: momento del día', group: 'despertar', active: true, builtin: true, bonus: true, multi: true, hint: SOLM_HINT, options: [
        { id: 'nada', label: 'Nada', pts: 0, x: true },
        { id: 'manana', label: 'Mañana', pts: 2 },
        { id: 'mediodia', label: 'Mediodía', pts: 1 },
        { id: 'tarde', label: 'Tarde', pts: 1 },
      ] },
      { id: 'ayu', label: 'Ayuno', group: 'combustible', active: true, builtin: true, options: [
        { id: 'lt13', label: '<13h', pts: 2 },
        { id: '13-15', label: '13–15', pts: 5 },
        { id: '15-17', label: '15–17', pts: 7 },
        { id: 'gt17', label: '>17h', pts: 10 },
      ] },
      { id: 'azu', label: 'Azúcar', group: 'combustible', active: true, builtin: true, options: food() },
      { id: 'hid', label: 'Hidratos', group: 'combustible', active: true, builtin: true, options: food() },
      { id: 'alc', label: 'Alcohol', group: 'combustible', active: true, builtin: true, options: food() },
      { id: 'lec', label: 'Lectura', group: 'mente', active: true, builtin: true, options: [
        { id: 'nada', label: 'Nada', pts: 1 },
        { id: 'lt15', label: '<15′', pts: 4 },
        { id: '15-30', label: '15–30′', pts: 6 },
        { id: '30-60', label: '30–60′', pts: 8 },
        { id: 'gt60', label: '>1h', pts: 10 },
      ] },
      { id: 'abs', label: 'Abdominales', group: 'entrenamiento', active: true, builtin: true, options: yesNo() },
      { id: 'fue', label: 'Fuerza', group: 'entrenamiento', active: true, builtin: true, options: yesNo() },
      { id: AEROBIC_ID, label: 'Aeróbico', group: 'entrenamiento', active: true, builtin: true, hint: 'Puntúa el tiempo; el tipo de actividad no cambia la nota', options: [
        { id: 'no', label: 'No', pts: 1, v: 0 },
        { id: '30m', label: '30′', pts: 5, v: 30 },
        { id: '1h', label: '1 h', pts: 8, v: 60 },
        { id: '90m', label: '1 h 30', pts: 10, v: 90 },
      ] },
    ],
    activities: ['Bici', 'Elíptica', 'Correr', 'Nadar', 'Waterpolo'],
    weeklyGoals: [
      { id: 'wg-fue', habit: 'fue', minPts: 10, times: 3 },
      { id: 'wg-ayu', habit: 'ayu', minPts: 7, times: 5 },
      { id: 'wg-aer', habit: AEROBIC_ID, minPts: 5, times: 4 },
      { id: 'wg-lec', habit: 'lec', minPts: 6, times: 4 },
      { id: 'wg-alc', habit: 'alc', minPts: 10, times: 6 },
      { id: 'wg-mad', habit: 'mad', minPts: 7, times: 5 },
    ],
    threshold: 60,
    cv: CONFIG_VERSION,
    u: 0,
  };
}

export const CONFIG_VERSION = 4;

/**
 * Lleva una configuración guardada al esquema actual.
 * v2: «Al despertar» pasa a ritmos circadianos (Acostarse, Sol en tiempo + momento del día)
 * y el aeróbico se mide en tramos de 30 min a 1 h 30.
 * v3: «Sol: momento del día» gana la opción «Nada» (0 puntos, excluyente).
 * v4: el sol pasa a ser un plus (hasta +10 sobre la nota): tiempo 0/2/4/6 y momento 0/2/1/1.
 */
export function migrateConfig(c: Config): Config {
  if ((c.cv ?? 1) >= CONFIG_VERSION) return c;
  const def = defaultConfig().habits;
  const fresh = (id: string) => def.find((h) => h.id === id)!;
  const v1 = (c.cv ?? 1) < 2;
  const habits = v1 ? c.habits.map((h) => (h.builtin && (h.id === 'sol' || h.id === AEROBIC_ID) ? { ...fresh(h.id), active: h.active } : h)) : [...c.habits];
  const insertAfter = (id: string, after: string) => {
    if (habits.some((h) => h.id === id)) return;
    const i = habits.findIndex((h) => h.id === after);
    habits.splice(i < 0 ? habits.length : i + 1, 0, fresh(id));
  };
  if (v1) {
    insertAfter('aco', 'mad');
    insertAfter('solm', 'sol');
  }
  const weeklyGoals = (c.cv ?? 1) < 2
    ? c.weeklyGoals.map((g) => (g.id === 'wg-aer' && g.habit === AEROBIC_ID ? { ...g, minPts: 5 } : g))
    : c.weeklyGoals;
  // v3: «Nada» en el momento del sol
  const solm = habits.findIndex((h) => h.id === 'solm' && h.builtin);
  if (solm >= 0 && !habits[solm].options.some((o) => o.id === 'nada')) {
    habits[solm] = { ...habits[solm], options: [{ ...fresh('solm').options[0] }, ...habits[solm].options] };
  }
  // v4: el sol, plus con su nueva escala (se respetan nombres y opciones añadidas a mano)
  if ((c.cv ?? 1) < 4) {
    for (const id of ['sol', 'solm']) {
      const i = habits.findIndex((h) => h.id === id && h.builtin);
      if (i < 0) continue;
      const def = fresh(id);
      const oldHint = id === 'sol' ? undefined : 'Puedes marcar varios: cada tramo suma';
      habits[i] = {
        ...habits[i], bonus: true,
        hint: habits[i].hint === oldHint ? def.hint : habits[i].hint,
        options: habits[i].options.map((o) => { const d = def.options.find((x) => x.id === o.id); return d ? { ...o, pts: d.pts } : o; }),
      };
    }
  }
  return { ...c, habits, weeklyGoals, cv: CONFIG_VERSION, u: Math.max(Date.now(), (c.u ?? 0) + 1) };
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
  return out;
}

/** Completa datos antiguos o importados con los campos que falten. */
export function normalizeData(input: any): Data {
  const def = defaultConfig();
  const c = (input && input.config) || {};
  // Hábitos válidos: con id, nombre y al menos una opción con puntos (sección desconocida → Mente)
  const okGroup = (g: unknown) => GROUPS.some((x) => x.id === g);
  const habitsIn: Habit[] = Array.isArray(c.habits) ? c.habits.filter((h: any) => h && typeof h.id === 'string' && typeof h.label === 'string' && Array.isArray(h.options))
    .map((h: any) => ({ ...h, group: okGroup(h.group) ? h.group : 'mente', active: h.active !== false,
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
    cv: hasHabits ? (typeof c.cv === 'number' ? c.cv : 1) : CONFIG_VERSION,
    u: typeof c.u === 'number' ? c.u : 0,
  };
  const days: Record<string, Day> = {};
  const src = (input && input.days) || {};
  for (const k of Object.keys(src)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    days[k] = cleanDay(src[k]);
  }
  const migratedConfig = migrateConfig(config);
  // Días guardados con la escala antigua del sol: se recalculan sus puntos (sin tocar la fecha de cambio,
  // así todos los dispositivos llegan al mismo resultado por su cuenta).
  if ((config.cv ?? 1) < 4) {
    for (const k of Object.keys(days)) {
      for (const h of migratedConfig.habits) {
        if (!h.bonus) continue;
        const e = days[k].h[h.id];
        if (e) days[k].h[h.id] = { ...e, p: entryPoints(h, e) };
      }
    }
  }
  return { v: 1, config: migratedConfig, days };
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

/**
 * Registros que se rellenan solos al marcar otro hábito.
 * Sin sol («Nada» en Sol: tiempo) no hay momento del día: se marca «Nada» en Sol: momento del día.
 */
export function linkedEntries(c: Config, h: Habit, e: Entry | undefined): Record<string, Entry> {
  if (h.id !== 'sol' || e?.o !== 'nada') return {};
  const m = c.habits.find((x) => x.id === 'solm' && x.active);
  const none = m?.options.find((o) => o.id === 'nada');
  return m && none ? { solm: { o: none.id, p: none.pts } } : {};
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

/** Puntos extra del día por hábitos «plus» (el sol): se suman tal cual a la nota. */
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

/**
 * Nota del día: 0–100 con los hábitos normales (los sin marcar cuentan 0, así crece a medida
 * que registras) más los puntos «plus» encima. Un día perfecto es 100; con sol puede pasar de 100.
 */
export function dayScore(day: Day | undefined, c: Config): number {
  if (!day) return 0;
  let sum = 0;
  let max = 0;
  for (const h of activeHabits(c)) {
    if (h.bonus) continue;
    const m = maxPts(h);
    max += m;
    const e = day.h[h.id];
    if (e) sum += Math.min(e.p, m);
  }
  return Math.round((max ? (sum / max) * 100 : 0) + dayBonus(day, c));
}

/** Nota máxima posible (100 + todos los plus). */
export const maxScore = (c: Config) => 100 + activeHabits(c).filter((h) => h.bonus).reduce((s, h) => s + maxPts(h), 0);

export function filledCount(day: Day | undefined, c: Config): number {
  if (!day) return 0;
  return activeHabits(c).filter((h) => day.h[h.id]).length;
}

export const RANKS = [
  { min: 0, name: 'APRENDIZ', color: '#C9D2F0' },
  { min: 40, name: 'GUERRERO', color: '#FF8A1F' },
  { min: 70, name: 'ÉLITE', color: '#FFC93C' },
  { min: 90, name: 'LEGENDARIO', color: '#4CC3FF' },
];

export function rankFor(score: number) {
  let i = 0;
  RANKS.forEach((r, j) => { if (score >= r.min) i = j; });
  const rank = RANKS[i];
  const next = RANKS[i + 1];
  const pct = next ? (score - rank.min) / (next.min - rank.min) : 1;
  return { index: i, rank, next, pct };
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
