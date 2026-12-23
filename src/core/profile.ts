// Lo que distingue a cada app (Julián, Carol…): nombre, dónde guarda sus datos,
// hábitos por defecto, secciones y logros. El resto del código es común.
import type { Config, Day, Entry, Habit } from './model';
import type { Achievement } from './stats';

export type Group = { id: string; label: string };

export type AppProfile = {
  /** Nombre visible de la app. */
  appName: string;
  /** Clave en IndexedDB donde se guardan los datos en el dispositivo. */
  storageKey: string;
  /** Prefijo de las claves de localStorage (sincronización, bienvenida…). */
  prefix: string;
  /** Canal para avisarse entre ventanas abiertas de la misma app. */
  channel: string;
  /** Repositorio privado y archivo que se proponen al conectar GitHub. */
  defaultRepo: string;
  defaultFile: string;
  /** Texto de ejemplo del campo «Tu nombre». */
  namePlaceholder: string;
  /** Ejemplo que acompaña a la explicación de «Plus» en el editor de hábitos. */
  plusExample?: string;
  groups: Group[];
  /** Ofrece en el editor de hábitos la opción «Descanso» (ver rest.ts). */
  restOption?: boolean;
  /** Cómo se dice «esta opción o una mejor» en los objetivos (por defecto, « o más»). */
  goalSuffix?: string;
  /** Puntos mínimos y máximos por opción en el editor (por defecto, de 0 a 10). */
  ptsRange?: [number, number];
  /** Puntos de «No» y «Sí» en un hábito nuevo (por defecto, 1 y 10). */
  newHabitPts?: [number, number];
  /** Sección a la que van los hábitos de una sección desconocida. */
  fallbackGroup: string;
  defaultConfig: () => Config;
  /** Versión actual del esquema de hábitos (`Config.cv`). */
  configVersion: number;
  /** Lleva una configuración antigua al esquema actual. */
  migrateConfig?: (c: Config) => Config;
  /** Ajusta los días guardados con un esquema antiguo (`fromCv`) a la configuración ya migrada. */
  migrateDays?: (fromCv: number, config: Config, days: Record<string, Day>, before: Config) => void;
  /** Registros que se rellenan solos al marcar otro hábito. */
  linkedEntries?: (c: Config, h: Habit, e: Entry | undefined) => Record<string, Entry>;
  achievements: Achievement[];
};

let current: AppProfile | null = null;

export function setProfile(p: AppProfile) {
  current = p;
}

export function profile(): AppProfile {
  if (!current) throw new Error('Falta configurar la app (setProfile)');
  return current;
}
