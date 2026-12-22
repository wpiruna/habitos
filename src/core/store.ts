// Estado de la app: se guarda en el dispositivo (IndexedDB) y avisa a la sincronización.
import { get, set, del } from 'idb-keyval';
import { useEffect, useState } from 'preact/hooks';
import { Data, Day, Config, emptyData, normalizeData } from './model';
import { mergeData, serialize } from './merge';
import { profile } from './profile';
import type { Todo } from './todos';

/** Clave de IndexedDB de la app (cada app guarda sus datos aparte). */
const KEY = () => profile().storageKey;

// Se crea en loadData(), cuando la app ya ha elegido su perfil
let data: Data = null as unknown as Data;
let ready = false;
/** La configuración guardada se acaba de pasar al esquema nuevo. */
export let migrated = false;

/**
 * Contadores para refrescar los campos de texto (peso, nota…) solo cuando su día
 * cambia desde fuera (otro dispositivo u otra ventana), nunca mientras escribes.
 */
let epoch = 0;
const dayGens: Record<string, number> = {};
export const dayGen = (k: string) => `${epoch}.${dayGens[k] ?? 0}`;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let onLocalChange: () => void = () => {};
export const setOnLocalChange = (fn: () => void) => { onLocalChange = fn; };

/** Aviso si el navegador no deja guardar (modo privado, almacenamiento lleno…). Solo una vez por sesión. */
let onSaveError: (e: unknown) => void = () => {};
let saveErrorShown = false;
export const setOnSaveError = (fn: (e: unknown) => void) => { onSaveError = fn; };
function saveFailed(e: unknown) {
  if (saveErrorShown) return;
  saveErrorShown = true;
  onSaveError(e);
}

export const getData = () => data;
export const isReady = () => ready;

// Varias ventanas de la app en el mismo dispositivo (app instalada + pestaña):
// cada una avisa a las demás al guardar, y estas fusionan día a día en vez de pisarse.
let channel: BroadcastChannel | null = null;
function openChannel() {
  if (channel || typeof BroadcastChannel === 'undefined') return;
  channel = new BroadcastChannel(profile().channel);
  channel.onmessage = async () => {
    try {
      const stored = await get(KEY());
      if (!stored) return;
      const merged = mergeData(data, normalizeData(stored));
      if (serialize(merged) !== serialize(data)) setData(merged, { local: false });
    } catch { /* ignorar */ }
  };
}

async function write() {
  try {
    await set(KEY(), data);
    channel?.postMessage('saved');
  } catch (e) {
    saveFailed(e);
  }
}

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(write, 150);
}
export function flushPersist() {
  clearTimeout(saveTimer);
  return write();
}

export async function loadData() {
  data = emptyData();
  openChannel();
  try {
    const stored = await get(KEY());
    if (stored) {
      data = normalizeData(stored);
      // Guardar ya migrado: si la configuración cambió de esquema, hay que subirla también.
      if (data.config.cv !== stored?.config?.cv) { await set(KEY(), data); migrated = true; }
    }
  } catch (e) {
    saveFailed(e); // sin IndexedDB: seguimos en memoria, pero avisando
  }
  ready = true;
  emit();
}

export function setData(next: Data, opts: { local: boolean }) {
  if (!opts.local) {
    for (const k of Object.keys(next.days)) if (next.days[k] !== data.days[k]) dayGens[k] = (dayGens[k] ?? 0) + 1;
  }
  data = next;
  persist();
  emit();
  if (opts.local) onLocalChange();
}

export function updateDay(key: string, fn: (d: Day) => void) {
  const prev = data.days[key] ?? { h: {}, u: 0 };
  const copy: Day = JSON.parse(JSON.stringify(prev));
  fn(copy);
  // Al cambiar lo marcado, el día se puntúa ya con el baremo actual
  if (copy.s != null && JSON.stringify(copy.h) !== JSON.stringify(prev.h)) delete copy.s;
  copy.u = Date.now();
  setData({ ...data, days: { ...data.days, [key]: copy } }, { local: true });
}

/** Deja el día sin datos. Se guarda como día vacío (no se borra) para que la sincronización no lo resucite. */
export function resetDay(key: string) {
  setData({ ...data, days: { ...data.days, [key]: { h: {}, u: Date.now() } } }, { local: true });
}

/** Vuelve a poner un día tal como estaba (para «Deshacer»). */
export function restoreDay(key: string, day: Day | undefined) {
  const days = { ...data.days };
  const now = Date.now();
  days[key] = day ? { ...day, u: now } : { h: {}, u: now };
  dayGens[key] = (dayGens[key] ?? 0) + 1;
  setData({ ...data, days }, { local: true });
}

export function updateConfig(fn: (c: Config) => void) {
  const copy: Config = JSON.parse(JSON.stringify(data.config));
  fn(copy);
  copy.u = Date.now();
  setData({ ...data, config: copy }, { local: true });
}

export function updateTodos(fn: (list: Todo[]) => void) {
  const todos: Todo[] = JSON.parse(JSON.stringify(data.todos ?? []));
  fn(todos);
  setData({ ...data, todos }, { local: true });
}

export async function wipeLocal() {
  clearTimeout(saveTimer);
  data = emptyData();
  await del(KEY()).catch(() => {});
  epoch++;
  emit();
}

export function useData(): Data {
  const [, force] = useState(0);
  const seen = data;
  useEffect(() => {
    const off = subscribe(() => force((v) => v + 1));
    if (data !== seen) force((v) => v + 1);
    return off;
  }, []);
  return data;
}
