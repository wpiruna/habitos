// Fusión de datos entre dispositivos y serialización estable.
import type { Data, Day } from './model';
import { normalizeData } from './model';
import { mergeTodos } from './todos';

/** Gana, día a día, la versión modificada más recientemente. Lo mismo para la configuración y para cada tarea pendiente. */
export function mergeData(a: Data, b: Data): Data {
  const days = { ...a.days };
  for (const k of Object.keys(b.days)) {
    const da = days[k];
    const db = b.days[k];
    if (!da || (db.u ?? 0) > (da.u ?? 0)) days[k] = db;
  }
  const config = (b.config.u ?? 0) > (a.config.u ?? 0) ? b.config : a.config;
  const todos = mergeTodos(a.todos, b.todos);
  return { v: 1, config, days, ...(todos.length ? { todos } : {}) };
}

/**
 * Primera vez que un dispositivo se conecta a un repositorio que ya tiene datos: manda lo del repositorio,
 * aunque en el dispositivo se haya tocado algo después. Lo que solo esté en el dispositivo se añade.
 * Lo que gana a algo más reciente se fecha `now`, para que otra ventana abierta no lo deshaga.
 */
export function mergeFirst(local: Data, remote: Data, now = Date.now()): Data {
  const out = mergeData(local, remote);
  // Una configuración que nunca se ha tocado (u = 0) no tiene nada que conservar
  if (remote.config.u > 0 && out.config !== remote.config) out.config = local.config.u > remote.config.u ? { ...remote.config, u: now } : remote.config;
  const same = (a: Day, b: Day) => JSON.stringify(sortKeys({ ...a, u: 0 })) === JSON.stringify(sortKeys({ ...b, u: 0 }));
  for (const k of Object.keys(remote.days)) {
    const l = local.days[k];
    const r = remote.days[k];
    // Un día vacío en el repositorio (borrado) no manda sobre uno con datos: gana el más reciente
    if (!l || (!Object.keys(r.h).length && Object.keys(r).length <= 2)) continue;
    const both: Day = { ...l, ...r, h: { ...l.h, ...r.h } };
    if (r.s == null) delete both.s;
    out.days[k] = same(both, r) && l.u <= r.u ? r : { ...both, u: now };
  }
  return out;
}

function sortKeys(x: any): any {
  if (Array.isArray(x)) return x.map(sortKeys);
  if (x && typeof x === 'object') {
    const out: any = {};
    for (const k of Object.keys(x).sort()) if (x[k] !== undefined) out[k] = sortKeys(x[k]);
    return out;
  }
  return x;
}

/** JSON con claves ordenadas: mismo contenido = mismo texto (para detectar cambios y tener diffs limpios). */
export function serialize(data: Data): string {
  const d = sortKeys(data);
  // Un día por línea: el historial de git queda legible.
  const dayLines = Object.keys(d.days).map((k) => `    ${JSON.stringify(k)}: ${JSON.stringify(d.days[k])}`);
  const todoLines = (d.todos ?? []).map((t: unknown) => `    ${JSON.stringify(t)}`);
  return '{\n'
    + `  "v": 1,\n`
    + `  "config": ${JSON.stringify(d.config, null, 2).replace(/\n/g, '\n  ')},\n`
    + `  "days": {${dayLines.length ? '\n' + dayLines.join(',\n') + '\n  ' : ''}}${todoLines.length ? ',' : ''}\n`
    + (todoLines.length ? `  "todos": [\n${todoLines.join(',\n')}\n  ]\n` : '')
    + '}\n';
}

export function parse(text: string): Data {
  const raw = JSON.parse(text);
  if (!raw || typeof raw !== 'object' || typeof raw.days !== 'object') throw new Error('El archivo no tiene el formato de Hábitos');
  return normalizeData(raw);
}
