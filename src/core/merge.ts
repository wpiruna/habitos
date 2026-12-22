// Fusión de datos entre dispositivos y serialización estable.
import type { Data } from './model';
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
