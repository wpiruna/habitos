// Modelo de datos, configuración por defecto y cálculo de puntuaciones.

export type Option = { id: string; label: string; pts: number; v?: number };
export type GroupId = 'despertar' | 'combustible' | 'mente' | 'entrenamiento';
export type Habit = {
  id: string;
  label: string;
  group: GroupId;
  options: Option[];
  active: boolean;
  builtin?: boolean;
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
  /** Puntuación mínima para que un día cuente para la racha. */
  threshold: number;
  u: number;
};
export type Data = { v: 1; config: Config; days: Record<string, Day> };

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'despertar', label: 'Al despertar' },
  { id: 'combustible', label: 'Combustible' },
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
      { id: 'sol', label: 'Sol', group: 'despertar', active: true, builtin: true, options: [
        { id: 'nada', label: 'Nada', pts: 1 },
        { id: 'lt10', label: '<10′', pts: 4 },
        { id: '10-30', label: '10–30′', pts: 7 },
        { id: 'gt30', label: '>30′', pts: 10 },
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
      { id: AEROBIC_ID, label: 'Aeróbico (minutos)', group: 'entrenamiento', active: true, builtin: true, options: [
        { id: '0', label: 'No', pts: 1, v: 0 },
        { id: '15', label: '15′', pts: 4, v: 15 },
        { id: '30', label: '30′', pts: 7, v: 30 },
        { id: '45', label: '45′', pts: 9, v: 45 },
        { id: '60', label: '60′+', pts: 10, v: 60 },
      ] },
    ],
    activities: ['Bici', 'Elíptica', 'Correr', 'Nadar', 'Waterpolo'],
    weeklyGoals: [
      { id: 'wg-fue', habit: 'fue', minPts: 10, times: 3 },
      { id: 'wg-ayu', habit: 'ayu', minPts: 7, times: 5 },
      { id: 'wg-aer', habit: AEROBIC_ID, minPts: 7, times: 4 },
      { id: 'wg-lec', habit: 'lec', minPts: 6, times: 4 },
      { id: 'wg-alc', habit: 'alc', minPts: 10, times: 6 },
      { id: 'wg-mad', habit: 'mad', minPts: 7, times: 5 },
    ],
    threshold: 60,
    u: 0,
  };
}

export function emptyData(): Data {
  return { v: 1, config: defaultConfig(), days: {} };
}

/** Completa datos antiguos o importados con los campos que falten. */
export function normalizeData(input: any): Data {
  const def = defaultConfig();
  const c = (input && input.config) || {};
  const config: Config = {
    habits: Array.isArray(c.habits) && c.habits.length ? c.habits : def.habits,
    activities: Array.isArray(c.activities) ? c.activities : def.activities,
    weeklyGoals: Array.isArray(c.weeklyGoals) ? c.weeklyGoals : def.weeklyGoals,
    weightGoal: typeof c.weightGoal === 'number' ? c.weightGoal : undefined,
    threshold: typeof c.threshold === 'number' ? c.threshold : def.threshold,
    u: typeof c.u === 'number' ? c.u : 0,
  };
  const days: Record<string, Day> = {};
  const src = (input && input.days) || {};
  for (const k of Object.keys(src)) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(k)) continue;
    const d = src[k] || {};
    days[k] = { ...d, h: d.h && typeof d.h === 'object' ? d.h : {}, u: typeof d.u === 'number' ? d.u : 0 };
  }
  return { v: 1, config, days };
}

// ---------- Puntuación ----------

export const activeHabits = (c: Config) => c.habits.filter((h) => h.active);
export const maxPts = (h: Habit) => h.options.reduce((m, o) => Math.max(m, o.pts), 0);

/** Nota del día de 0 a 100. Los hábitos sin marcar cuentan 0, así la nota crece a medida que registras. */
export function dayScore(day: Day | undefined, c: Config): number {
  if (!day) return 0;
  let sum = 0;
  let max = 0;
  for (const h of activeHabits(c)) {
    const m = maxPts(h);
    max += m;
    const e = day.h[h.id];
    if (e) sum += Math.min(e.p, m);
  }
  return max ? Math.round((sum / max) * 100) : 0;
}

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
