// Perfil de «Hábitos Carol»: sus hábitos, secciones, niveles del jardín, ánimo de Jupi y Paquita y postales.
import { Config, Day, Habit, Option, WeeklyGoal, AEROBIC_ID, dayScore, entryPoints, addDays, weekStart, todayKey } from '../core/model';
import { Achievement, count, maxRun, pts, eachDay, weeklyProgress } from '../core/stats';
import type { AppProfile } from '../core/profile';

export const GROUPS = [
  { id: 'levantarse', label: 'Levantarse' },
  { id: 'cuerpo', label: 'Cuerpo' },
  { id: 'calma', label: 'Calma' },
  { id: 'mente', label: 'Mente' },
  { id: 'cuidado', label: 'Cuidado personal' },
  { id: 'casa', label: 'Casa y organización' },
  { id: 'carino', label: 'Amorcitos' },
  { id: 'tareas', label: 'Tareas obligatorias' },
];

/** Color de cada sección: punto del título y fondo del icono. */
export const GROUP_TONE: Record<string, { dot: string; tint: string }> = {
  levantarse: { dot: '#F2C76B', tint: '#FDF3D9' },
  cuerpo: { dot: '#F3B47A', tint: '#FDEBDC' },
  calma: { dot: '#B8A4E0', tint: '#EEE8FA' },
  mente: { dot: '#8FB3D9', tint: '#E6F0FA' },
  cuidado: { dot: '#E3A0CF', tint: '#FAE6F4' },
  casa: { dot: '#9DCBB0', tint: '#E5F4EB' },
  carino: { dot: '#F4A3B5', tint: '#FBE3EA' },
  tareas: { dot: '#C9A58F', tint: '#F5EAE3' },
};

const yesNo = (si: number): Option[] => [
  { id: 'no', label: 'No', pts: 0 },
  { id: 'si', label: 'Sí', pts: si },
];
const habit = (id: string, group: string, label: string, options: Option[], hint?: string): Habit =>
  ({ id, label, group, active: true, builtin: true, ...(hint ? { hint } : {}), options });

// Hábitos, opciones y puntos tal como los pidió Carol (diciembre de 2026)
const HABITS = (): Habit[] => [
  habit('mad', 'levantarse', 'Levantarme temprano', [
    { id: '730', label: '7:30 o antes', pts: 4 },
    { id: '730-8', label: '7:30–8:00', pts: 2 },
    { id: 'gt8', label: 'Más tarde', pts: 0 },
  ]),
  habit('ikigai', 'levantarse', 'Repasar Ikigai', yesNo(1)),

  habit(AEROBIC_ID, 'cuerpo', 'Aeróbico', [
    { id: 'no', label: 'Nada', pts: 0, v: 0 },
    { id: 'lt20', label: '<20′', pts: 2, v: 15 },
    { id: '20-40', label: '20–40′', pts: 6, v: 30 },
    { id: 'gt40', label: '>40′', pts: 7, v: 45 },
  ]),
  habit('fue', 'cuerpo', 'Fuerza', [
    { id: 'no', label: 'Nada', pts: 0 },
    { id: 'lt20', label: '<20′', pts: 2 },
    { id: '20-30', label: '20–30′', pts: 6 },
    { id: 'gt30', label: '>30′', pts: 7 },
  ]),
  habit('extra', 'cuerpo', 'Ejercicio extra por la tarde', yesNo(7)),
  // Id distinto del «agua» de antes (litros al día): no significan lo mismo
  habit('vasos', 'cuerpo', 'Agua', [
    { id: '2', label: '2 vasos', pts: 1 },
    { id: 'gt2', label: 'Más de 2 vasos', pts: 2 },
  ], 'Los vasos de la mañana'),
  habit('hid', 'cuerpo', 'Hidratos', [
    { id: 'nada', label: 'Nada', pts: 3 },
    { id: 'poco', label: 'Poco', pts: 2 },
    { id: 'moderado', label: 'Moder.', pts: 1 },
    { id: 'mucho', label: 'Mucho', pts: 0 },
  ]),

  habit('humor', 'calma', 'Humor', yesNo(1)),
  habit('relax', 'calma', 'Relajación', yesNo(3)),
  habit('resp', 'calma', 'Respiración', yesNo(3)),
  habit('lec', 'calma', 'Lectura', yesNo(3)),
  habit('movil', 'calma', 'Móvil', [
    { id: 'lt1', label: '<1 h', pts: 7 },
    { id: '1-2', label: '1–2 h', pts: 5 },
    { id: '2-3', label: '2–3 h', pts: 0 },
    { id: 'gt3', label: '>3 h', pts: 0 },
  ], 'Cuanto menos, mejor'),
  habit('compras', 'calma', 'No comprar nada en internet', [
    { id: 'no', label: 'No he comprado', pts: 3 },
    { id: 'si', label: 'He comprado', pts: 0 },
  ]),

  habit('estudio', 'mente', 'Estudiar o aprender algo nuevo', yesNo(3), 'Ortografía, historia, geografía…'),
  { ...habit('tv', 'mente', 'TV, uno al día', [
    { id: 'yt', label: 'YouTube', pts: 3 },
    { id: 'serie', label: 'Serie', pts: 2 },
    { id: 'peli', label: 'Película', pts: 0 },
  ], 'Puedes marcar varias: YouTube educativo (máx. 30 min), serie (máx. 1 h), película (máx. 2 h)'), multi: true },

  habit('unas', 'cuidado', 'Uñas', yesNo(2)),
  habit('pelo', 'cuidado', 'Cuidado del pelo', yesNo(2)),
  habit('maq', 'cuidado', 'Maquillaje y limpieza', yesNo(1)),

  habit('casa', 'casa', 'Casa o varios', yesNo(2)),
  habit('org', 'casa', 'Organización', yesNo(2), 'Cuentas, actividad personal o del hogar'),

  habit('jupi', 'carino', 'Pasear, peinar o jugar con Jupi', yesNo(4)),
  habit('papas', 'carino', 'Hablar con mis papás', yesNo(4)),
  habit('papa', 'carino', 'Mimar a Papá', yesNo(5)),

  habit('remedios', 'tareas', 'Los remedios', yesNo(0)),
  habit('dientes', 'tareas', 'Dientes de Jupi', yesNo(5)),
  habit('planos', 'tareas', 'Hacer planos', yesNo(1)),
  habit('conc', 'tareas', 'Concentración', yesNo(1)),
  habit('paz', 'tareas', 'No tener problemas con nadie', [
    { id: 'no', label: 'Sin problemas', pts: 1 },
    { id: 'si', label: 'He tenido', pts: -10 },
  ]),
  habit('hablar', 'tareas', 'No hablar mal de nadie, ni criticar, ni juzgar', [
    { id: 'no', label: 'No lo he hecho', pts: 1 },
    { id: 'si', label: 'Lo he hecho', pts: -2 },
  ]),
  habit('aco', 'tareas', 'Acostarme temprano', [
    { id: 'lt22', label: '22:00 o antes', pts: 10 },
    { id: '2230', label: '22:00–22:30', pts: 8 },
    { id: '23', label: '22:30–23:00', pts: 6 },
    { id: '2330', label: '23:00–23:30', pts: 4 },
    { id: '00', label: 'Más tarde', pts: 0 },
  ], 'Lo ideal: entre las 22:00 y las 22:30'),
];

/** Metas semanales: hábito, puntos mínimos para que el día cuente y días por semana. */
const GOALS = (): WeeklyGoal[] => ([
  ['mad', 2, 5], ['ikigai', 1, 3],
  [AEROBIC_ID, 2, 3], ['fue', 2, 3], ['extra', 7, 1], ['vasos', 1, 3],
  ['humor', 1, 3], ['relax', 3, 3], ['resp', 3, 3], ['lec', 3, 3], ['compras', 3, 3],
  ['estudio', 3, 3], ['tv', 2, 2],
  ['unas', 2, 2], ['pelo', 2, 3], ['maq', 1, 3],
  ['casa', 2, 3], ['org', 2, 1],
  ['jupi', 4, 5], ['papas', 4, 5], ['papa', 5, 7],
  ['remedios', 0, 7, 'si'], ['dientes', 5, 7], ['planos', 1, 4], ['conc', 1, 3],
] as [string, number, number, string?][]).map(([id, minPts, times, opt]) => ({ id: `wg-${id}`, habit: id, minPts, times, ...(opt ? { opt } : {}) }));

// ---------- Niveles del día, según las huellitas (los eligió Carol) ----------
export const GOOD_DAY = 60;
export const DAY_LEVELS = [
  { id: 'mejorar', from: 0, label: 'A mejorar', range: 'menos de 50', color: '#FBE3EA' },
  { id: 'regular', from: 50, label: 'Regular', range: '50–59', color: '#F7C1CE' },
  { id: 'bueno', from: GOOD_DAY, label: 'Día bueno', range: '60–74', color: '#EE8FA6' },
  { id: 'excelente', from: 75, label: 'Excelente', range: '75 o más', color: '#D9667F' },
];
export const dayLevel = (score: number) => [...DAY_LEVELS].reverse().find((l) => score >= l.from) ?? DAY_LEVELS[0];

export function defaultConfig(): Config {
  return {
    habits: HABITS(),
    activities: [],
    weeklyGoals: GOALS(),
    name: 'Carol',
    threshold: GOOD_DAY,
    cv: CONFIG_VERSION,
    u: 0,
  };
}

export const CONFIG_VERSION = 4;

/** v3 y v4: la lista de Carol sustituye a la anterior y el mínimo de un día bueno es 60. Se conservan los hábitos añadidos a mano y el nombre. */
function migrateConfig(c: Config): Config {
  if ((c.cv ?? 1) >= CONFIG_VERSION) return c;
  const own = c.habits.filter((h) => !h.builtin);
  return {
    ...c,
    habits: [...HABITS(), ...own],
    weeklyGoals: [...GOALS(), ...c.weeklyGoals.filter((g) => own.some((h) => h.id === g.habit))],
    threshold: GOOD_DAY,
    cv: CONFIG_VERSION,
  };
}

/** Opción de las listas anteriores → opción equivalente de la actual (las que no salen aquí no cambian). */
const OLD_OPTIONS: Record<string, Record<string, string>> = {
  fue: { si: '20-30', '20-40': '20-30', gt40: 'gt30' },
  relax: { nada: 'no', lt10: 'si', '10-20': 'si', gt20: 'si' },
  lec: { nada: 'no', lt15: 'si', '15-30': 'si', gt30: 'si' },
  movil: { '1-15': '1-2', '15-2': '1-2', gt2: '2-3' },
  aco: { '22-23': '2230', '23-24': '2330', gt24: '00' },
  jupi: { lt30: 'si', '30-60': 'si', gt60: 'si' },
};

/** Los días ya pasados conservan la nota que tuvieron; lo marcado se lleva a las opciones nuevas. */
function migrateDays(fromCv: number, config: Config, days: Record<string, Day>, before: Config) {
  if (fromCv >= 4) return;
  const today = todayKey();
  for (const [k, d] of Object.entries(days)) {
    if (k < today && d.s == null && Object.keys(d.h).length) d.s = dayScore(d, before);
    for (const h of config.habits) {
      const e = d.h[h.id];
      if (!e || !h.builtin) continue;
      const o = OLD_OPTIONS[h.id]?.[e.o] ?? e.o;
      d.h[h.id] = { ...e, o, p: entryPoints(h, { ...e, o }) };
    }
  }
}

// ---------- Niveles: un jardín que crece con las huellitas acumuladas ----------
const LEVELS = ['Semillita', 'Brotecito', 'Brote feliz', 'Hojita', 'Florecilla', 'Flor abierta', 'Ramito', 'Macetero', 'Jardincito', 'Jardín en flor', 'Bosque de mimos'];
export const levelName = (level: number) => LEVELS[Math.min(level, LEVELS.length) - 1];

// ---------- Ánimo del día: cómo están Jupi y Paquita según la nota ----------
export type Mood = { text: string; jupiSleepy: boolean; paquitaSleepy: boolean };
export function moodFor(score: number, isToday: boolean, filled = 0): Mood {
  if (score <= 0 && filled) return { text: isToday ? 'Hay ratos difíciles. Jupi y Paquita se acurrucan contigo: el siguiente pasito suma.' : 'Fue un día difícil. Jupi y Paquita se acurrucaron contigo.', jupiSleepy: true, paquitaSleepy: true };
  if (score <= 0) return { text: isToday ? 'Jupi y Paquita siguen dormiditos. ¡Despiértalos con tu primer hábito!' : 'Este día aún no tiene nada marcado.', jupiSleepy: true, paquitaSleepy: true };
  if (score < 50) return { text: isToday ? 'Buen comienzo: Jupi ya ha abierto un ojito.' : 'Un día tranquilito. Jupi y Paquita te quieren igual.', jupiSleepy: false, paquitaSleepy: true };
  if (score < GOOD_DAY) return { text: isToday ? 'Jupi mueve la colita: ¡ya casi es un día bueno!' : 'Jupi mueve la colita: te quedaste muy cerquita.', jupiSleepy: false, paquitaSleepy: true };
  if (score < 75) return { text: '¡Día bueno! Jupi da saltitos y Paquita ronronea.', jupiSleepy: false, paquitaSleepy: false };
  if (score < 100) return { text: '¡Día excelente! Jupi y Paquita están orgullosísimos de ti.', jupiSleepy: false, paquitaSleepy: false };
  return { text: '¡Día perfecto! Jupi y Paquita te dan un abrazo enorme.', jupiSleepy: false, paquitaSleepy: false };
}

// ---------- Postales (logros) ----------
const score = (c: { data: { config: Config } }, d: Parameters<typeof dayScore>[0]) => dayScore(d, c.data.config);

export const ACHIEVEMENTS: Achievement[] = [
  { id: 'primer', title: 'Primer pasito', desc: 'Registra tu primer día', target: 1, value: (c) => (c.first ? 1 : 0) },
  { id: 'racha7', title: 'Una semana de mimos', desc: '7 días seguidos con mimos', target: 7, value: (c) => c.best },
  { id: 'racha30', title: 'Un mes de mimos', desc: '30 días seguidos con mimos', target: 30, value: (c) => c.best },
  { id: 'racha100', title: 'Cien días de mimos', desc: '100 días seguidos con mimos', target: 100, value: (c) => c.best },
  { id: 'racha365', title: 'Un año precioso', desc: '365 días seguidos con mimos', target: 365, value: (c) => c.best },
  { id: 'abrazo', title: 'Día de abrazo', desc: 'Un día con 90 o más', target: 1, value: (c) => count(c, (d) => score(c, d) >= 90) },
  { id: 'abrazo10', title: 'Diez abrazos', desc: '10 días con 90 o más', target: 10, value: (c) => count(c, (d) => score(c, d) >= 90) },
  { id: 'perfect', title: 'Día perfecto', desc: 'Un día con 100 huellitas', target: 1, value: (c) => count(c, (d) => score(c, d) >= 100) },
  { id: 'jupi', title: 'Ratitos con Jupi', desc: '30 días paseando, peinando o jugando con Jupi', target: 30, value: (c) => count(c, (d) => pts(d, 'jupi') >= 4) },
  { id: 'jupi7', title: 'Jupi feliz', desc: '7 días seguidos dedicándole un rato a Jupi', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'jupi') >= 4) },
  { id: 'dientes', title: 'Sonrisa de Jupi', desc: '30 días cuidando los dientes de Jupi', target: 30, value: (c) => count(c, (d) => pts(d, 'dientes') >= 5) },
  { id: 'agua', title: 'Bien hidratada', desc: '7 días seguidos con tus vasos de agua de la mañana', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'vasos') >= 1) },
  { id: 'lectora', title: 'Ratón de biblioteca', desc: '30 días de lectura', target: 30, value: (c) => count(c, (d) => pts(d, 'lec') >= 3) },
  { id: 'calma', title: 'Calma de gata', desc: '20 días de relajación', target: 20, value: (c) => count(c, (d) => pts(d, 'relax') >= 3) },
  { id: 'movil', title: 'Desconectada', desc: '7 días seguidos con menos de 2 h de móvil', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'movil') >= 5) },
  { id: 'cama', title: 'Dulces sueños', desc: '7 noches seguidas acostándote a las 22:30 o antes', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'aco') >= 8) },
  { id: 'madruga', title: 'Buenos días, sol', desc: '20 días en pie a las 8:00 o antes', target: 20, value: (c) => count(c, (d) => pts(d, 'mad') >= 2) },
  { id: 'papas', title: 'Cerca de papá y mamá', desc: '20 días hablando con tus padres', target: 20, value: (c) => count(c, (d) => pts(d, 'papas') >= 4) },
  { id: 'papa', title: 'Mimos para Papá', desc: '20 días mimando a Papá', target: 20, value: (c) => count(c, (d) => pts(d, 'papa') >= 5) },
  { id: 'fuerza', title: 'Fuerte y feliz', desc: '30 sesiones de fuerza', target: 30, value: (c) => count(c, (d) => pts(d, 'fue') >= 2) },
  { id: 'cardio', title: 'Corazón contento', desc: '1.000 minutos de aeróbico', target: 1000, value: (c) => { let m = 0; eachDay(c, (d) => { m += d?.h[AEROBIC_ID]?.v ?? 0; }); return m; } },
  { id: 'semana10', title: 'Semana florida', desc: 'Cumple 10 objetivos en una misma semana', target: 10, value: (c) => {
    let n = 0;
    if (c.first) for (let w = weekStart(c.first); w <= c.today; w = addDays(w, 7)) n = Math.max(n, weeklyProgress(c.data, w).filter((p) => p.met).length);
    return n;
  } },
  { id: 'semana', title: 'Semana redonda', desc: 'Cumple todos los objetivos de una semana', target: 1, value: (c) => {
    if (!c.first || !c.data.config.weeklyGoals.length) return 0;
    let n = 0;
    for (let w = weekStart(c.first); w <= c.today; w = addDays(w, 7)) {
      if (weeklyProgress(c.data, w).every((p) => p.met)) n++;
    }
    return n;
  } },
  { id: 'nivel10', title: 'Jardín en flor', desc: 'Llega al nivel 10', target: 10, value: (c) => c.level },
];

export const carol: AppProfile = {
  appName: 'Hábitos Carol',
  storageKey: 'habitos-carol-data-v1',
  prefix: 'habitos-carol',
  channel: 'habitos-carol-data',
  defaultRepo: 'habitos-carol-datos',
  defaultFile: 'habitos.json',
  namePlaceholder: 'Por ejemplo, Carol',
  groups: GROUPS,
  goalSuffix: ' o mejor',
  ptsRange: [-20, 10],
  newHabitPts: [0, 3],
  fallbackGroup: 'calma',
  defaultConfig,
  configVersion: CONFIG_VERSION,
  migrateConfig,
  migrateDays,
  achievements: ACHIEVEMENTS,
};
