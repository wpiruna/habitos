// Dibujos propios de la app de Julián: icono y arte de cada hábito.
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
