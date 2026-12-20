// Estado de la app: se guarda en el dispositivo (IndexedDB) y avisa a la sincronización.
import { get, set, del } from 'idb-keyval';
import { useEffect, useState } from 'preact/hooks';
import { Data, Day, Config, emptyData, normalizeData } from './model';

const KEY = 'habitos-data-v1';

let data: Data = emptyData();
let ready = false;
/** La configuración guardada se acaba de pasar al esquema nuevo. */
export let migrated = false;
/** Sube cada vez que llegan datos de otro dispositivo, para refrescar los campos de texto. */
export let remoteGen = 0;

const listeners = new Set<() => void>();
const emit = () => listeners.forEach((l) => l());
export const subscribe = (l: () => void) => { listeners.add(l); return () => { listeners.delete(l); }; };

let onLocalChange: () => void = () => {};
export const setOnLocalChange = (fn: () => void) => { onLocalChange = fn; };

export const getData = () => data;
export const isReady = () => ready;

let saveTimer: ReturnType<typeof setTimeout> | undefined;
function persist() {
  clearTimeout(saveTimer);
  saveTimer = setTimeout(() => { set(KEY, data).catch(() => {}); }, 150);
}
export function flushPersist() {
  clearTimeout(saveTimer);
  return set(KEY, data).catch(() => {});
}

export async function loadData() {
  try {
    const stored = await get(KEY);
    if (stored) {
      data = normalizeData(stored);
      // Guardar ya migrado: si la configuración cambió de esquema, hay que subirla también.
      if (data.config.cv !== stored?.config?.cv) { await set(KEY, data).catch(() => {}); migrated = true; }
    }
  } catch { /* sin IndexedDB: seguimos en memoria */ }
  ready = true;
  emit();
}

export function setData(next: Data, opts: { local: boolean }) {
  data = next;
  if (!opts.local) remoteGen++;
  persist();
  emit();
  if (opts.local) onLocalChange();
}

export function updateDay(key: string, fn: (d: Day) => void) {
  const prev = data.days[key] ?? { h: {}, u: 0 };
  const copy: Day = JSON.parse(JSON.stringify(prev));
  fn(copy);
  copy.u = Date.now();
  setData({ ...data, days: { ...data.days, [key]: copy } }, { local: true });
}

/** Deja el día sin datos. Se guarda como día vacío (no se borra) para que la sincronización no lo resucite. */
export function resetDay(key: string) {
  setData({ ...data, days: { ...data.days, [key]: { h: {}, u: Date.now() } } }, { local: true });
}

export function updateConfig(fn: (c: Config) => void) {
  const copy: Config = JSON.parse(JSON.stringify(data.config));
  fn(copy);
  copy.u = Date.now();
  setData({ ...data, config: copy }, { local: true });
}

export async function wipeLocal() {
  data = emptyData();
  await del(KEY).catch(() => {});
  remoteGen++;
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
