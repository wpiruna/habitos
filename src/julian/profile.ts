// Perfil de la app de Julián: hábitos, secciones, migraciones, rangos y medallas.
import {
  Config, Day, Entry, Habit, Option, AEROBIC_ID, entryPoints, addDays, weekStart,
} from '../core/model';
import { Achievement, count, maxRun, pts, eachDay, weeklyProgress } from '../core/stats';
import { scoreOn } from '../core/rest';
import type { AppProfile } from '../core/profile';

export type GroupId = 'despertar' | 'combustible' | 'mente' | 'entrenamiento';

export const GROUPS: { id: GroupId; label: string }[] = [
  { id: 'despertar', label: 'Ritmos circadianos' },
  { id: 'combustible', label: 'Alimentación' },
  { id: 'mente', label: 'Mente' },
  { id: 'entrenamiento', label: 'Entrenamiento' },
];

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
      { id: 'abs', label: 'Abdominales', group: 'entrenamiento', active: true, builtin: true, rest: true, options: yesNo() },
      { id: 'fue', label: 'Fuerza', group: 'entrenamiento', active: true, builtin: true, rest: true, options: yesNo() },
      { id: AEROBIC_ID, label: 'Aeróbico', group: 'entrenamiento', active: true, builtin: true, rest: true, hint: 'Puntúa el tiempo; el tipo de actividad no cambia la nota', options: [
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

export const CONFIG_VERSION = 5;

/**
 * Lleva una configuración guardada al esquema actual.
 * v2: «Al despertar» pasa a ritmos circadianos (Acostarse, Sol en tiempo + momento del día)
 * y el aeróbico se mide en tramos de 30 min a 1 h 30.
 * v3: «Sol: momento del día» gana la opción «Nada» (0 puntos, excluyente).
 * v4: el sol pasa a ser un plus (hasta +10 sobre la nota): tiempo 0/2/4/6 y momento 0/2/1/1.
 * v5: fuerza, abdominales y aeróbico piden descanso (`rest`). No toca nada más.
 */
function migrateConfig(c: Config): Config {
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
  // v5: descanso entre entrenamientos
  for (const id of ['abs', 'fue', AEROBIC_ID]) {
    const i = habits.findIndex((h) => h.id === id && h.builtin);
    if (i >= 0) habits[i] = { ...habits[i], rest: true };
  }
  // Desde v4 la fecha no depende del momento: todos los dispositivos llegan a lo mismo y ninguno pisa cambios más nuevos
  const u = (c.cv ?? 1) < 4 ? Math.max(Date.now(), (c.u ?? 0) + 1) : (c.u ?? 0) + 1;
  return { ...c, habits, weeklyGoals, cv: CONFIG_VERSION, u };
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


/**
 * Sin sol («Nada» en Sol: tiempo) no hay momento del día: se marca «Nada» en Sol: momento del día.
 */
export function linkedEntries(c: Config, h: Habit, e: Entry | undefined): Record<string, Entry> {
  if (h.id !== 'sol' || e?.o !== 'nada') return {};
  const m = c.habits.find((x) => x.id === 'solm' && x.active);
  const none = m?.options.find((o) => o.id === 'nada');
  return m && none ? { solm: { o: none.id, p: none.pts } } : {};
}

/**
 * Días guardados con la escala antigua del sol (antes de v4): se recalculan sus puntos sin tocar
 * la fecha de cambio, así todos los dispositivos llegan al mismo resultado por su cuenta.
 */
function migrateDays(fromCv: number, config: Config, days: Record<string, Day>) {
  if (fromCv >= 4) return;
  for (const k of Object.keys(days)) {
    for (const h of config.habits) {
      if (!h.bonus) continue;
      const e = days[k].h[h.id];
      if (e) days[k].h[h.id] = { ...e, p: entryPoints(h, e) };
    }
  }
}

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primer', title: 'Primer paso', desc: 'Registra tu primer día', target: 1, value: (c) => (c.first ? 1 : 0) },
  { id: 'racha7', title: 'Constancia', desc: '7 días de racha', target: 7, value: (c) => c.best },
  { id: 'racha30', title: 'Disciplina de hierro', desc: '30 días de racha', target: 30, value: (c) => c.best },
  { id: 'racha100', title: 'Imparable', desc: '100 días de racha', target: 100, value: (c) => c.best },
  { id: 'racha365', title: 'Leyenda viva', desc: '365 días de racha', target: 365, value: (c) => c.best },
  { id: 'legend', title: 'Despertar legendario', desc: 'Un día con 90 o más', target: 1, value: (c) => count(c, (_, k) => scoreOn(c.data, k) >= 90) },
  { id: 'legend10', title: 'Poder desbordado', desc: '10 días con 90 o más', target: 10, value: (c) => count(c, (_, k) => scoreOn(c.data, k) >= 90) },
  { id: 'perfect', title: 'Día perfecto', desc: 'Un día con 100 puntos', target: 1, value: (c) => count(c, (_, k) => scoreOn(c.data, k) >= 100) },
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


export const julian: AppProfile = {
  appName: 'Hábitos',
  storageKey: 'habitos-data-v1',
  prefix: 'habitos',
  channel: 'habitos-data',
  defaultRepo: 'habitos-datos',
  defaultFile: 'habitos.json',
  namePlaceholder: 'Por ejemplo, Julián',
  plusExample: 'como el sol',
  groups: GROUPS,
  fallbackGroup: 'mente',
  restOption: true,
  defaultConfig,
  configVersion: CONFIG_VERSION,
  migrateConfig,
  migrateDays,
  linkedEntries,
  achievements: ACHIEVEMENTS,
};
