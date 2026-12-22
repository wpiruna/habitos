// Lista de pendientes: tareas con nombre que se marcan como hechas y, dos semanas después, desaparecen.
export type Todo = {
  id: string;
  text: string;
  /** Creación (ms): da el orden de la lista. */
  c: number;
  /** Cuándo se marcó como hecha (ms). Sin él, está pendiente. */
  done?: number;
  /** Quitada: se guarda solo la marca un tiempo, para que otro dispositivo no la resucite. */
  del?: boolean;
  /** Última modificación (ms). Se usa para fusionar entre dispositivos. */
  u: number;
};

export const DAY_MS = 864e5;
/** Días que una tarea hecha sigue a la vista. */
export const DONE_DAYS = 14;
const TOMB_DAYS = 90;

const expired = (t: Todo, now: number) => t.done != null && now - t.done >= DONE_DAYS * DAY_MS;
const tomb = (t: Todo): Todo => ({ id: t.id, text: '', c: t.c, del: true, u: t.u });

/** Quita las hechas hace dos semanas y olvida las marcas de borrado muy antiguas. */
function tidy(list: Todo[], now: number): Todo[] {
  return list.map((t) => (!t.del && expired(t, now) ? tomb(t) : t))
    .filter((t) => !t.del || now - t.u < TOMB_DAYS * DAY_MS)
    .sort((a, b) => a.c - b.c || (a.id < b.id ? -1 : 1));
}

const num = (x: unknown): x is number => typeof x === 'number' && Number.isFinite(x);

/** Deja solo tareas válidas: una copia dañada no debe romper la app. */
export function cleanTodos(input: unknown, now = Date.now()): Todo[] {
  if (!Array.isArray(input)) return [];
  const byId = new Map<string, Todo>();
  for (const t of input) {
    if (!t || typeof t.id !== 'string' || typeof t.text !== 'string' || (!t.del && !t.text.trim())) continue;
    const u = num(t.u) ? t.u : 0;
    const c = num(t.c) ? t.c : u;
    byId.set(t.id, t.del ? tomb({ id: t.id, text: '', c, u }) : { id: t.id, text: t.text, c, ...(num(t.done) ? { done: t.done } : {}), u });
  }
  return tidy([...byId.values()], now);
}

/** Gana, tarea a tarea, la versión modificada más recientemente. */
export function mergeTodos(a: Todo[] = [], b: Todo[] = [], now = Date.now()): Todo[] {
  const byId = new Map(a.map((t) => [t.id, t]));
  for (const t of b) {
    const x = byId.get(t.id);
    if (!x || t.u > x.u) byId.set(t.id, t);
  }
  return tidy([...byId.values()], now);
}

/** Pendientes (la más nueva arriba) y hechas (la última arriba). */
export function splitTodos(list: Todo[] = [], now = Date.now()) {
  const live = list.filter((t) => !t.del && !expired(t, now));
  return {
    pending: live.filter((t) => t.done == null).sort((a, b) => b.c - a.c),
    done: live.filter((t) => t.done != null).sort((a, b) => b.done! - a.done!),
  };
}
