// Perfil de «Hábitos Carol»: sus hábitos, secciones, niveles del jardín, ánimo de Jupi y Paquita y postales.
import { Config, Option, AEROBIC_ID, dayScore, addDays, weekStart } from '../core/model';
import { Achievement, count, maxRun, pts, eachDay, weeklyProgress } from '../core/stats';
import type { AppProfile } from '../core/profile';

export const GROUPS = [
  { id: 'cuerpo', label: 'Cuerpo' },
  { id: 'calma', label: 'Calma y mente' },
  { id: 'descanso', label: 'Descanso' },
  { id: 'comida', label: 'Alimentación' },
  { id: 'carino', label: 'Cariño' },
];

/** Color de cada sección: punto del título y fondo del icono. */
export const GROUP_TONE: Record<string, { dot: string; tint: string }> = {
  cuerpo: { dot: '#F3B47A', tint: '#FDEBDC' },
  calma: { dot: '#B8A4E0', tint: '#EEE8FA' },
  descanso: { dot: '#8FB3D9', tint: '#E6F0FA' },
  comida: { dot: '#9DCBB0', tint: '#E5F4EB' },
  carino: { dot: '#F4A3B5', tint: '#FBE3EA' },
};

const yesNo = (): Option[] => [
  { id: 'no', label: 'No', pts: 1 },
  { id: 'si', label: 'Sí', pts: 10 },
];

export function defaultConfig(): Config {
  return {
    habits: [
      { id: AEROBIC_ID, label: 'Aeróbico', group: 'cuerpo', active: true, builtin: true, options: [
        { id: 'no', label: 'No', pts: 1, v: 0 },
        { id: 'lt20', label: '<20′', pts: 5, v: 15 },
        { id: '20-40', label: '20–40′', pts: 8, v: 30 },
        { id: 'gt40', label: '>40′', pts: 10, v: 45 },
      ] },
      { id: 'fue', label: 'Fuerza', group: 'cuerpo', active: true, builtin: true, options: yesNo() },
      { id: 'relax', label: 'Relajación', group: 'calma', active: true, builtin: true, options: [
        { id: 'nada', label: 'Nada', pts: 1 },
        { id: 'lt10', label: '<10′', pts: 5 },
        { id: '10-20', label: '10–20′', pts: 8 },
        { id: 'gt20', label: '>20′', pts: 10 },
      ] },
      { id: 'lec', label: 'Lectura', group: 'calma', active: true, builtin: true, options: [
        { id: 'nada', label: 'Nada', pts: 1 },
        { id: 'lt15', label: '<15′', pts: 5 },
        { id: '15-30', label: '15–30′', pts: 8 },
        { id: 'gt30', label: '>30′', pts: 10 },
      ] },
      { id: 'movil', label: 'Móvil', group: 'calma', active: true, builtin: true, hint: 'Cuanto menos, mejor', options: [
        { id: 'lt1', label: '<1 h', pts: 10 },
        { id: '1-15', label: '1–1,5 h', pts: 6 },
        { id: '15-2', label: '1,5–2 h', pts: 3 },
        { id: 'gt2', label: '>2 h', pts: 1 },
      ] },
      { id: 'aco', label: 'Acostarse temprano', group: 'descanso', active: true, builtin: true, hint: 'La hora a la que te acuestas esa noche', options: [
        { id: 'lt22', label: '<22 h', pts: 10 },
        { id: '22-23', label: '22–23 h', pts: 7 },
        { id: '23-24', label: '23–00 h', pts: 4 },
        { id: 'gt24', label: '>00 h', pts: 1 },
      ] },
      { id: 'agua', label: 'Agua', group: 'comida', active: true, builtin: true, options: [
        { id: 'lt1', label: '<1 l', pts: 2 },
        { id: '1-15', label: '1–1,5 l', pts: 5 },
        { id: '15-2', label: '1,5–2 l', pts: 8 },
        { id: 'gt2', label: '>2 l', pts: 10 },
      ] },
      { id: 'hid', label: 'Hidratos', group: 'comida', active: true, builtin: true, options: [
        { id: 'nada', label: 'Nada', pts: 10 },
        { id: 'poco', label: 'Poco', pts: 7 },
        { id: 'moderado', label: 'Moder.', pts: 4 },
        { id: 'mucho', label: 'Mucho', pts: 1 },
      ] },
      { id: 'jupi', label: 'Paseo con Jupi', group: 'carino', active: true, builtin: true, options: [
        { id: 'no', label: 'No', pts: 1 },
        { id: 'lt30', label: '<30′', pts: 5 },
        { id: '30-60', label: '30–60′', pts: 8 },
        { id: 'gt60', label: '>1 h', pts: 10 },
      ] },
      { id: 'papas', label: 'Hablar con papás', group: 'carino', active: true, builtin: true, options: [
        { id: 'si', label: 'Sí', pts: 10 },
        { id: 'no', label: 'No', pts: 1 },
      ] },
      { id: 'papa', label: 'Mimar a Papá', group: 'carino', active: true, builtin: true, options: [
        { id: 'si', label: 'Sí', pts: 10 },
        { id: 'no', label: 'No', pts: 1 },
      ] },
    ],
    activities: [],
    weeklyGoals: [
      { id: 'wg-jupi', habit: 'jupi', minPts: 8, times: 5 },
      { id: 'wg-aer', habit: AEROBIC_ID, minPts: 5, times: 3 },
      { id: 'wg-fue', habit: 'fue', minPts: 10, times: 2 },
      { id: 'wg-lec', habit: 'lec', minPts: 8, times: 4 },
      { id: 'wg-papas', habit: 'papas', minPts: 10, times: 3 },
    ],
    name: 'Carol',
    threshold: 60,
    cv: CONFIG_VERSION,
    u: 0,
  };
}

export const CONFIG_VERSION = 2;

/** Pone al día la configuración guardada sin tocar lo que Carol haya cambiado a mano. */
function migrateConfig(c: Config): Config {
  if ((c.cv ?? 1) >= CONFIG_VERSION) return c;
  const def = defaultConfig().habits;
  let habits = [...c.habits];
  // v2: el paseo con Jupi pasa a «Cariño» y llega «Mimar a Papá»
  if ((c.cv ?? 1) < 2) {
    const j = habits.findIndex((h) => h.id === 'jupi' && h.builtin && h.group === 'cuerpo');
    if (j >= 0) {
      const [jupi] = habits.splice(j, 1);
      const at = habits.findIndex((h) => h.group === 'carino');
      habits.splice(at < 0 ? habits.length : at, 0, { ...jupi, group: 'carino' });
    }
    if (!habits.some((h) => h.id === 'papa')) {
      const after = habits.findIndex((h) => h.id === 'papas');
      habits = [...habits.slice(0, after < 0 ? habits.length : after + 1), def.find((h) => h.id === 'papa')!, ...habits.slice(after < 0 ? habits.length : after + 1)];
    }
  }
  return { ...c, habits, cv: CONFIG_VERSION };
}

// ---------- Niveles: un jardín que crece con las huellitas acumuladas ----------
const LEVELS = ['Semillita', 'Brotecito', 'Brote feliz', 'Hojita', 'Florecilla', 'Flor abierta', 'Ramito', 'Macetero', 'Jardincito', 'Jardín en flor', 'Bosque de mimos'];
export const levelName = (level: number) => LEVELS[Math.min(level, LEVELS.length) - 1];

// ---------- Ánimo del día: cómo están Jupi y Paquita según la nota ----------
export type Mood = { text: string; jupiSleepy: boolean; paquitaSleepy: boolean };
export function moodFor(score: number, isToday: boolean): Mood {
  if (score <= 0) return { text: isToday ? 'Jupi y Paquita siguen dormiditos. ¡Despiértalos con tu primer hábito!' : 'Este día aún no tiene nada marcado.', jupiSleepy: true, paquitaSleepy: true };
  if (score < 40) return { text: 'Buen comienzo: Jupi ya ha abierto un ojito.', jupiSleepy: false, paquitaSleepy: true };
  if (score < 70) return { text: 'Jupi mueve la colita: vas por muy buen camino.', jupiSleepy: false, paquitaSleepy: true };
  if (score < 90) return { text: '¡Jupi da saltitos y Paquita ronronea! Qué día tan bonito.', jupiSleepy: false, paquitaSleepy: false };
  if (score < 100) return { text: 'Día de abrazo: Jupi y Paquita están orgullosísimos de ti.', jupiSleepy: false, paquitaSleepy: false };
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
  { id: 'jupi', title: 'Paseítos con Jupi', desc: '30 paseos de 30 minutos o más', target: 30, value: (c) => count(c, (d) => pts(d, 'jupi') >= 8) },
  { id: 'jupi7', title: 'Jupi feliz', desc: '7 días seguidos sacando a Jupi', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'jupi') >= 5) },
  { id: 'agua', title: 'Bien hidratada', desc: '7 días seguidos bebiendo 1,5 l o más', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'agua') >= 8) },
  { id: 'lectora', title: 'Ratón de biblioteca', desc: '30 días leyendo 15 minutos o más', target: 30, value: (c) => count(c, (d) => pts(d, 'lec') >= 8) },
  { id: 'calma', title: 'Calma de gata', desc: '20 días relajándote 10 minutos o más', target: 20, value: (c) => count(c, (d) => pts(d, 'relax') >= 8) },
  { id: 'movil', title: 'Desconectada', desc: '7 días seguidos con menos de 1,5 h de móvil', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'movil') >= 6) },
  { id: 'cama', title: 'Dulces sueños', desc: '7 noches seguidas acostándote antes de las 23 h', target: 7, value: (c) => maxRun(c, (d) => pts(d, 'aco') >= 7) },
  { id: 'papas', title: 'Cerca de papá y mamá', desc: '20 días hablando con tus padres', target: 20, value: (c) => count(c, (d) => pts(d, 'papas') >= 10) },
  { id: 'papa', title: 'Mimos para Papá', desc: '20 días mimando a Papá', target: 20, value: (c) => count(c, (d) => pts(d, 'papa') >= 10) },
  { id: 'fuerza', title: 'Fuerte y feliz', desc: '30 sesiones de fuerza', target: 30, value: (c) => count(c, (d) => pts(d, 'fue') >= 10) },
  { id: 'cardio', title: 'Corazón contento', desc: '1.000 minutos de aeróbico', target: 1000, value: (c) => { let m = 0; eachDay(c, (d) => { m += d?.h[AEROBIC_ID]?.v ?? 0; }); return m; } },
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
  fallbackGroup: 'calma',
  defaultConfig,
  configVersion: CONFIG_VERSION,
  migrateConfig,
  achievements: ACHIEVEMENTS,
};
