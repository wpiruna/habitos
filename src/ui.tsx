import { useEffect, useRef, useState } from 'preact/hooks';
import type { ComponentChildren } from 'preact';
import { useSync, SyncState } from './sync';

// ---------- Iconos (trazo) ----------
const I = (p: { d: ComponentChildren; size?: number; color?: string }) => (
  <svg viewBox="0 0 24 24" width={p.size ?? 22} height={p.size ?? 22} fill="none" stroke={p.color ?? 'currentColor'} stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{p.d}</svg>
);
export const IconBolt = () => <I d={<path d="M13 2 4 14h7l-1 8 9-12h-7z" />} />;
export const IconChart = () => <I d={<><path d="M3 3v18h18" /><path d="m7 15 4-4 3 3 6-7" /></>} />;
export const IconTrophy = () => <I d={<><path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z" /><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3" /></>} />;
export const IconGear = () => <I d={<><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" /></>} />;
export const IconFlame = () => (
  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#FF8A1F" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2c1 4 6 6 6 12a6 6 0 0 1-12 0c0-3 2-5 3-7 1 2 2 3 3 3 0-3-1-5 0-8z" /></svg>
);
export const IconMedal = ({ color }: { color: string }) => (
  <svg class="ico" viewBox="0 0 40 40" aria-hidden="true">
    <path d="M13 2h6l-3 12h-6zM27 2h-6l3 12h6z" fill={color} opacity=".55" />
    <circle cx="20" cy="25" r="12" fill="none" stroke={color} stroke-width="3" />
    <path d="m20 18 2.1 4.3 4.7.7-3.4 3.3.8 4.7-4.2-2.2-4.2 2.2.8-4.7-3.4-3.3 4.7-.7z" fill={color} />
  </svg>
);

// ---------- Indicador de sincronización ----------
const SYNC_TEXT: Record<SyncState['status'], string> = {
  off: 'Sincronización desactivada',
  pending: 'Cambios pendientes de sincronizar',
  syncing: 'Sincronizando…',
  ok: 'Sincronizado',
  error: 'Error de sincronización',
  offline: 'Sin conexión: se sincronizará al volver',
};
/** Indicador de sincronización: nube con color según el estado. Lleva a Ajustes. */
export function SyncDot({ onClick }: { onClick: () => void }) {
  const s = useSync();
  const off = s.status === 'off' || s.status === 'offline';
  return (
    <button class={`sync-ind ${s.status}`} title={SYNC_TEXT[s.status]} aria-label={SYNC_TEXT[s.status]} onClick={onClick}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
        <path d="M7 18h10a4 4 0 0 0 .6-7.95A6 6 0 0 0 6.1 9.2 4.5 4.5 0 0 0 7 18z" />
        {s.status === 'ok' ? <path d="m9.5 13.5 2 2 3.5-4" /> : null}
        {s.status === 'error' ? <path d="M12 10.5v3M12 16h.01" /> : null}
        {s.status === 'pending' || s.status === 'syncing' ? <path d="M12 16v-5m-2 2 2-2 2 2" /> : null}
        {off ? <path d="M4 4l16 16" /> : null}
      </svg>
    </button>
  );
}
export const syncText = (s: SyncState) => SYNC_TEXT[s.status];

export function Header({ title, right, onSync }: { title: string; right?: ComponentChildren; onSync: () => void }) {
  return (
    <header class="top">
      <h1 class="title">{title}</h1>
      <div class="top-r">{right}<SyncDot onClick={onSync} /></div>
    </header>
  );
}

/** Aviso destacado cuando la sincronización falla (el icono de la nube se pasa por alto fácilmente). */
export function SyncAlert({ onFix }: { onFix: () => void }) {
  const s = useSync();
  if (s.status !== 'error') return null;
  return (
    <div class="sync-alert" role="alert">
      <span><b>No se pudo sincronizar.</b> {s.error}</span>
      <button class="btn small" onClick={onFix}>Revisar</button>
    </div>
  );
}

// ---------- Avisos (con acción opcional, p. ej. «Deshacer») ----------
type ToastAction = { label: string; run: () => void };
type ToastState = { msg: string; action?: ToastAction; tone?: 'error'; id: number } | null;
let toastState: ToastState = null;
let toastTimer: ReturnType<typeof setTimeout> | undefined;
let toastSeq = 0;
const toastListeners = new Set<() => void>();
const toastEmit = () => toastListeners.forEach((l) => l());
export function toast(msg: string, opts: { action?: ToastAction; tone?: 'error'; ms?: number } = {}) {
  toastState = { msg, action: opts.action, tone: opts.tone, id: ++toastSeq };
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastState = null; toastEmit(); }, opts.ms ?? (opts.action ? 6000 : 2600));
  toastEmit();
}
export function Toaster() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((v) => v + 1); toastListeners.add(l); return () => { toastListeners.delete(l); }; }, []);
  const t = toastState;
  if (!t) return null;
  return (
    <div class={`toast ${t.tone ?? ''}`} role={t.tone === 'error' ? 'alert' : 'status'} key={t.id}>
      <span>{t.msg}</span>
      {t.action ? (
        <button class="toast-act" onClick={() => { const a = t.action!; toastState = null; clearTimeout(toastTimer); toastEmit(); a.run(); }}>{t.action.label}</button>
      ) : null}
    </div>
  );
}

// ---------- Diálogos propios (sustituyen a confirm/alert del navegador) ----------
type DialogReq = { title: string; body?: ComponentChildren; ok: string; cancel?: string; danger?: boolean; resolve: (v: boolean) => void };
let dialog: DialogReq | null = null;
const dialogListeners = new Set<() => void>();
const dialogEmit = () => dialogListeners.forEach((l) => l());
/** Pregunta con un diálogo de la app. Resuelve true si se acepta. Sin `cancel`, es un aviso con un solo botón. */
export function ask(o: { title: string; body?: ComponentChildren; ok?: string; cancel?: string | null; danger?: boolean }): Promise<boolean> {
  return new Promise((resolve) => {
    dialog?.resolve(false);
    dialog = { title: o.title, body: o.body, ok: o.ok ?? 'Aceptar', cancel: o.cancel === null ? undefined : (o.cancel ?? 'Cancelar'), danger: o.danger, resolve };
    dialogEmit();
  });
}
export function DialogHost() {
  const [, force] = useState(0);
  const okRef = useRef<HTMLButtonElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  useEffect(() => { const l = () => force((v) => v + 1); dialogListeners.add(l); return () => { dialogListeners.delete(l); }; }, []);
  const d = dialog;
  useEffect(() => {
    if (!d) return;
    const prev = document.activeElement as HTMLElement | null;
    // En acciones peligrosas el foco empieza en «Cancelar»: un Intro por error no borra nada
    (d.danger && cancelRef.current ? cancelRef.current : okRef.current)?.focus();
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') close(false); };
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('keydown', onKey); prev?.focus?.(); };
  }, [d]);
  if (!d) return null;
  const close = (v: boolean) => { if (dialog !== d) return; dialog = null; dialogEmit(); d.resolve(v); };
  return (
    <div class="dlg-back" onClick={(e) => { if (e.target === e.currentTarget) close(false); }}>
      <div class={`dlg ${d.danger ? 'danger' : ''}`} role="alertdialog" aria-modal="true" aria-labelledby="dlg-t" aria-describedby={d.body ? 'dlg-b' : undefined}>
        <h2 id="dlg-t">{d.title}</h2>
        {d.body ? <div id="dlg-b" class="dlg-body">{d.body}</div> : null}
        <div class="dlg-btns">
          {d.cancel ? <button ref={cancelRef} class="btn ghost" onClick={() => close(false)}>{d.cancel}</button> : null}
          <button ref={okRef} class={`btn ${d.danger ? 'danger-fill' : 'primary'}`} onClick={() => close(true)}>{d.ok}</button>
        </div>
      </div>
    </div>
  );
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button class={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}

// ---------- Botón central GUARDAR (vive en la barra inferior) ----------
let pendingSave = false;
const saveListeners = new Set<() => void>();
/** Pide a la pantalla Hoy que guarde y celebre. Si aún no está montada, lo hará al montarse. */
export function requestSave() {
  if (saveListeners.size) saveListeners.forEach((l) => l());
  else pendingSave = true;
}
export function useSaveRequest(fn: () => void) {
  const ref = useRef(fn);
  ref.current = fn;
  useEffect(() => {
    const l = () => ref.current();
    saveListeners.add(l);
    if (pendingSave) { pendingSave = false; l(); }
    return () => { saveListeners.delete(l); };
  }, []);
}

// ---------- Icono de la app ----------
export const AppIcon = ({ size = 36 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
    <rect width="512" height="512" rx="112" fill="#0A0E1F" />
    <circle cx="256" cy="256" r="160" fill="none" stroke="#24305A" stroke-width="34" />
    <path d="M256 96a160 160 0 1 1-151 106" fill="none" stroke="#FF8A1F" stroke-width="34" stroke-linecap="round" />
    <path d="M278 150 196 276h58l-18 90 82-128h-58z" fill="#FFC93C" />
  </svg>
);

// ---------- Iconos y lemas de los hábitos ----------
const HABIT_ART: Record<string, { icon: string; sub: string }> = {
  mad: { sub: 'DESPERTAR TEMPRANO', icon: 'M3 18h18M6 18a6 6 0 0 1 12 0M12 4v3M4.9 8.9 7 11M19.1 8.9 17 11M8 21h8' },
  aco: { sub: 'DESCANSO REPARADOR', icon: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z' },
  sol: { sub: 'LUZ NATURAL', icon: 'M12 7a5 5 0 1 0 0 10 5 5 0 0 0 0-10zM12 1v3M12 20v3M4.2 4.2l2.1 2.1M17.7 17.7l2.1 2.1M1 12h3M20 12h3M4.2 19.8l2.1-2.1M17.7 6.3l2.1-2.1' },
  solm: { sub: 'CADA TRAMO SUMA', icon: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2' },
  ayu: { sub: 'VENTANA DE AYUNO', icon: 'M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10s10 4 10 10' },
  azu: { sub: 'DULCES Y AZÚCAR', icon: 'M12 2 3 7v10l9 5 9-5V7zM3 7l9 5 9-5M12 12v10' },
  hid: { sub: 'PAN, PASTA, ARROZ', icon: 'M12 22V8M12 8c-3 0-4-3-4-5 2 0 4 1 4 5zm0 0c3 0 4-3 4-5-2 0-4 1-4 5zM12 15c-3 0-4-3-4-5 2 0 4 1 4 5zm0 0c3 0 4-3 4-5-2 0-4 1-4 5z' },
  alc: { sub: 'BEBIDAS', icon: 'M8 2h8l-1 7a3 3 0 0 1-6 0zM12 12v8M8 22h8' },
  lec: { sub: 'ENFOQUE MENTAL', icon: 'M2 4h7a3 3 0 0 1 3 3v14a2 2 0 0 0-2-2H2zM22 4h-7a3 3 0 0 0-3 3v14a2 2 0 0 1 2-2h8z' },
  abs: { sub: 'NÚCLEO DE ACERO', icon: 'M8 3h8v18H8zM8 9h8M8 15h8M12 3v18' },
  fue: { sub: 'ENTRENAMIENTO PESADO', icon: 'M6 7v10M18 7v10M3 10v4M21 10v4M6 12h12' },
  aer: { sub: 'RESISTENCIA', icon: 'M3 12h4l2-6 4 12 2-6h6' },
};
const STAR = 'm12 2 3 6.5 7 1-5 5 1.2 7L12 18l-6.2 3.5L7 14.5l-5-5 7-1z';
export const habitArt = (id: string) => HABIT_ART[id] ?? { icon: STAR, sub: '' };
