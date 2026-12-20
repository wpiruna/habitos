import { useEffect, useState } from 'preact/hooks';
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
export function SyncDot({ onClick }: { onClick: () => void }) {
  const s = useSync();
  return <button class={`sync-dot ${s.status}`} title={SYNC_TEXT[s.status]} aria-label={SYNC_TEXT[s.status]} onClick={onClick} />;
}
export const syncText = (s: SyncState) => SYNC_TEXT[s.status];

export function Header({ title, right, onSync }: { title: string; right?: ComponentChildren; onSync: () => void }) {
  return (
    <div class="top">
      <h1 class="title">{title}<SyncDot onClick={onSync} /></h1>
      {right}
    </div>
  );
}

// ---------- Avisos ----------
let toastMsg = '';
let toastTimer: ReturnType<typeof setTimeout> | undefined;
const toastListeners = new Set<() => void>();
export function toast(msg: string) {
  toastMsg = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { toastMsg = ''; toastListeners.forEach((l) => l()); }, 2600);
  toastListeners.forEach((l) => l());
}
export function Toaster() {
  const [, force] = useState(0);
  useEffect(() => { const l = () => force((v) => v + 1); toastListeners.add(l); return () => { toastListeners.delete(l); }; }, []);
  return toastMsg ? <div class="toast" role="status">{toastMsg}</div> : null;
}

export function Switch({ on, onChange, label }: { on: boolean; onChange: (v: boolean) => void; label: string }) {
  return <button class={`switch ${on ? 'on' : ''}`} role="switch" aria-checked={on} aria-label={label} onClick={() => onChange(!on)} />;
}
