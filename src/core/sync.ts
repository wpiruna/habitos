// Sincronización con un repositorio privado de GitHub (API de contenidos).
// Cada guardado es un commit: el historial del repo es tu copia de seguridad.
import { useEffect, useState } from 'preact/hooks';
import { getData, setData, isReady } from './store';
import { mergeData, mergeFirst, serialize, parse } from './merge';
import { todayKey } from './model';

export type SyncSettings = { owner: string; repo: string; path: string; token: string };
export type SyncStatus = 'off' | 'pending' | 'syncing' | 'ok' | 'error' | 'offline';
export type SyncState = { status: SyncStatus; last?: number; error?: string };

import { profile } from './profile';

// Claves en localStorage, con el prefijo de cada app
const SETTINGS_KEY = () => `${profile().prefix}-sync`;
const LAST_KEY = () => `${profile().prefix}-sync-last`;
const PENDING_KEY = () => `${profile().prefix}-sync-pending`;
/** Repositorio con el que este dispositivo ya se ha sincronizado alguna vez. */
const BASE_KEY = () => `${profile().prefix}-sync-base`;
const baseOf = (s: SyncSettings) => `${s.owner}/${s.repo}/${s.path}`.toLowerCase();

/** ¿Es la primera vez con este repositorio? (los dispositivos conectados antes de existir la marca solo tienen la fecha) */
function isFirstSync(s: SyncSettings) {
  const base = localStorage.getItem(BASE_KEY());
  return base ? base !== baseOf(s) : !localStorage.getItem(LAST_KEY());
}

/** Al borrar los datos del dispositivo: la próxima conexión vuelve a ser la primera. */
export function forgetSync() {
  saveSettings(null);
  for (const k of [LAST_KEY(), PENDING_KEY(), BASE_KEY()]) localStorage.removeItem(k);
  st = { status: 'off' };
  emit();
}

export function getSettings(): SyncSettings | null {
  try {
    const s = JSON.parse(localStorage.getItem(SETTINGS_KEY()) || 'null');
    return s && s.owner && s.repo && s.token ? s : null;
  } catch { return null; }
}
export function saveSettings(s: SyncSettings | null) {
  if (s) localStorage.setItem(SETTINGS_KEY(), JSON.stringify(s));
  else localStorage.removeItem(SETTINGS_KEY());
  st = { status: s ? 'pending' : 'off', last: cur().last };
  emit();
}

// Se calcula al primer uso (cuando la app ya ha elegido su perfil)
let st: SyncState | null = null;
const cur = (): SyncState => (st ??= {
  status: getSettings() ? (localStorage.getItem(PENDING_KEY()) ? 'pending' : 'ok') : 'off',
  last: Number(localStorage.getItem(LAST_KEY())) || undefined,
});
const listeners = new Set<() => void>();
function emit() { listeners.forEach((l) => l()); }
function setState(s: Partial<SyncState>) { st = { ...cur(), ...s }; emit(); }
export const getSyncState = () => cur();
export function useSync(): SyncState {
  const [, force] = useState(0);
  useEffect(() => { listeners.add(force as any); return () => { listeners.delete(force as any); }; }, []);
  return cur();
}

// ---------- Base64 con UTF-8 ----------
function b64encode(str: string) {
  const bytes = new TextEncoder().encode(str);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
function b64decode(b64: string) {
  const bin = atob(b64.replace(/\s/g, ''));
  return new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)));
}

// ---------- API de GitHub ----------
class GhError extends Error { constructor(msg: string, public status: number) { super(msg); } }

function headers(s: SyncSettings, accept = 'application/vnd.github+json') {
  return { Authorization: `Bearer ${s.token}`, Accept: accept, 'X-GitHub-Api-Version': '2022-11-28' };
}
const fileUrl = (s: SyncSettings) =>
  `https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}/contents/${s.path.split('/').map(encodeURIComponent).join('/')}`;

function explain(status: number, body: string) {
  if (status === 401) return 'El token no es válido o ha caducado.';
  if (status === 403) return 'El token no tiene permiso de escritura en ese repositorio (Contents: Read and write).';
  if (status === 404) return 'No encuentro el repositorio. Revisa el usuario, el nombre y que el token tenga acceso a él.';
  return `GitHub respondió ${status}: ${body.slice(0, 120)}`;
}

/** Comprueba que el repositorio existe, es privado y el token puede escribir. */
export async function testConnection(s: SyncSettings): Promise<string> {
  const r = await fetch(`https://api.github.com/repos/${encodeURIComponent(s.owner)}/${encodeURIComponent(s.repo)}`, { headers: headers(s), cache: 'no-store' });
  if (!r.ok) throw new GhError(explain(r.status, await r.text()), r.status);
  const j = await r.json();
  if (!j.private) throw new GhError('Ese repositorio es público: tus datos se verían. Usa uno privado.', 400);
  if (j.permissions && j.permissions.push === false) throw new GhError(explain(403, ''), 403);
  return j.full_name;
}

async function getRemote(s: SyncSettings): Promise<{ text: string | null; sha: string | null }> {
  const r = await fetch(fileUrl(s), { headers: headers(s), cache: 'no-store' });
  if (r.status === 404) {
    // ¿No existe el archivo o no existe el repo? Lo distingue testConnection.
    await testConnection(s);
    return { text: null, sha: null };
  }
  if (!r.ok) throw new GhError(explain(r.status, await r.text()), r.status);
  const j = await r.json();
  if (j.content) return { text: b64decode(j.content), sha: j.sha };
  // Archivos de más de 1 MB: pedir el contenido en bruto
  const raw = await fetch(fileUrl(s), { headers: headers(s, 'application/vnd.github.raw+json'), cache: 'no-store' });
  if (!raw.ok) throw new GhError(explain(raw.status, await raw.text()), raw.status);
  return { text: await raw.text(), sha: j.sha };
}

async function putRemote(s: SyncSettings, text: string, sha: string | null) {
  const r = await fetch(fileUrl(s), {
    method: 'PUT',
    headers: { ...headers(s), 'Content-Type': 'application/json' },
    body: JSON.stringify({ message: `Registro ${todayKey()}`, content: b64encode(text), ...(sha ? { sha } : {}) }),
  });
  if (r.status === 409 || r.status === 422) throw new GhError('conflict', 409);
  if (!r.ok) throw new GhError(explain(r.status, await r.text()), r.status);
}

// ---------- Orquestación ----------
let running: Promise<void> | null = null;
let again = false;
let timer: ReturnType<typeof setTimeout> | undefined;

export function markPendingAndSchedule() {
  if (!getSettings()) return;
  localStorage.setItem(PENDING_KEY(), '1');
  if (cur().status !== 'syncing') setState({ status: 'pending' });
  clearTimeout(timer);
  timer = setTimeout(() => { syncNow(); }, 4000);
}

export function syncNow(): Promise<void> {
  clearTimeout(timer);
  if (running) { again = true; return running; }
  running = doSync().finally(() => {
    running = null;
    if (again) { again = false; syncNow(); }
  });
  return running;
}

async function doSync() {
  const s = getSettings();
  if (!s || !isReady()) return;
  if (!navigator.onLine) { setState({ status: 'offline' }); return; }
  setState({ status: 'syncing', error: undefined });
  const merge = isFirstSync(s) ? mergeFirst : mergeData;
  try {
    for (let attempt = 0; attempt < 3; attempt++) {
      const local = getData();
      const remote = await getRemote(s);
      const remoteData = remote.text ? parse(remote.text) : null;
      const merged = remoteData ? merge(local, remoteData) : local;
      const text = serialize(merged);
      if (text !== remote.text) {
        try { await putRemote(s, text, remote.sha); }
        catch (e) { if (e instanceof GhError && e.status === 409) continue; throw e; }
      }
      // Si mientras tanto has tocado algo, getData() ya no es `local`: lo fusionamos de nuevo.
      const now = getData();
      const finalData = now === local ? merged : merge(now, merged);
      if (serialize(finalData) !== serialize(now)) setData(finalData, { local: false });
      if (now !== local) { again = true; }
      else localStorage.removeItem(PENDING_KEY());
      const last = Date.now();
      localStorage.setItem(LAST_KEY(), String(last));
      localStorage.setItem(BASE_KEY(), baseOf(s));
      setState({ status: localStorage.getItem(PENDING_KEY()) ? 'pending' : 'ok', last });
      return;
    }
    throw new Error('Otro dispositivo está guardando a la vez. Se reintentará.');
  } catch (e: any) {
    const offline = !navigator.onLine || e instanceof TypeError;
    setState({ status: offline ? 'offline' : 'error', error: offline ? undefined : e?.message || String(e) });
  }
}
