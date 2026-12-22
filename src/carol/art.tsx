// Dibujos de «Hábitos Carol»: Jupi (caniche toy albaricoque), Paquita (gata persa gris),
// el corazón de huellitas, el icono de la app y los iconos de cada hábito.

export function Jupi({ size = 150, sleepy = false }: { size?: number; sleepy?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={sleepy ? 'Jupi, dormido' : 'Jupi, despierto'} class={`pet jupi ${sleepy ? 'sleepy' : 'awake'}`}>
      <g class="tail">
        <circle cx="154" cy="132" r="13" fill="#D88E52" />
        <circle cx="162" cy="120" r="12" fill="#EBA96E" />
      </g>
      <ellipse cx="100" cy="150" rx="44" ry="36" fill="#EBA96E" />
      <circle cx="72" cy="142" r="17" fill="#EBA96E" />
      <circle cx="128" cy="142" r="17" fill="#EBA96E" />
      <ellipse cx="100" cy="140" rx="22" ry="20" fill="#F6C793" />
      <rect x="80" y="150" width="14" height="32" rx="7" fill="#D88E52" />
      <rect x="106" y="150" width="14" height="32" rx="7" fill="#D88E52" />
      <circle cx="86" cy="183" r="10" fill="#EBA96E" />
      <circle cx="114" cy="183" r="10" fill="#EBA96E" />
      <g class="head">
        <g fill="#D88E52">
          <circle cx="63" cy="78" r="14" /><circle cx="58" cy="96" r="14" /><circle cx="62" cy="113" r="12" />
          <circle cx="137" cy="78" r="14" /><circle cx="142" cy="96" r="14" /><circle cx="138" cy="113" r="12" />
        </g>
        <circle cx="100" cy="84" r="34" fill="#EBA96E" />
        <g fill="#F3B97F">
          <circle cx="83" cy="54" r="14" /><circle cx="100" cy="45" r="16" /><circle cx="117" cy="54" r="14" />
        </g>
        <circle cx="78" cy="97" r="6" fill="#F29A8E" opacity=".55" />
        <circle cx="122" cy="97" r="6" fill="#F29A8E" opacity=".55" />
        <ellipse cx="100" cy="101" rx="18" ry="14" fill="#F6C793" />
        {sleepy ? (
          <path d="M81 81q6 5 12 0M107 81q6 5 12 0" stroke="#3B2A25" stroke-width="2.6" fill="none" stroke-linecap="round" />
        ) : (
          <>
            <circle cx="87" cy="80" r="5.5" fill="#3B2A25" />
            <circle cx="113" cy="80" r="5.5" fill="#3B2A25" />
            <circle cx="88.8" cy="78.2" r="1.8" fill="#fff" />
            <circle cx="114.8" cy="78.2" r="1.8" fill="#fff" />
          </>
        )}
        <ellipse cx="100" cy="94" rx="6.5" ry="5" fill="#3B2A25" />
        <path d="M100 99v4M93 105q7 6 14 0" stroke="#3B2A25" stroke-width="2.4" fill="none" stroke-linecap="round" />
      </g>
    </svg>
  );
}

export function Paquita({ size = 82, sleepy = false }: { size?: number; sleepy?: boolean }) {
  return (
    <svg viewBox="0 0 200 200" width={size} height={size} role="img" aria-label={sleepy ? 'Paquita, echando la siesta' : 'Paquita, despierta'} class={`pet paquita ${sleepy ? 'sleepy' : 'awake'}`}>
      <path d="M146 182c22-2 32-26 14-38" stroke="#444851" stroke-width="18" fill="none" stroke-linecap="round" />
      <ellipse cx="100" cy="152" rx="54" ry="38" fill="#565B66" />
      <g fill="#727884">
        <circle cx="84" cy="132" r="17" /><circle cx="100" cy="127" r="19" /><circle cx="116" cy="132" r="17" />
      </g>
      <ellipse cx="80" cy="185" rx="13" ry="8" fill="#727884" />
      <ellipse cx="120" cy="185" rx="13" ry="8" fill="#727884" />
      <path d="M60 68 66 38l24 18z" fill="#444851" stroke="#444851" stroke-width="6" stroke-linejoin="round" />
      <path d="M140 68l-6-30-24 18z" fill="#444851" stroke="#444851" stroke-width="6" stroke-linejoin="round" />
      <path d="M67 60l2-13 11 9z" fill="#9C7F86" />
      <path d="M133 60l-2-13-11 9z" fill="#9C7F86" />
      <g fill="#565B66">
        <circle cx="62" cy="98" r="17" /><circle cx="138" cy="98" r="17" />
        <circle cx="70" cy="116" r="15" /><circle cx="130" cy="116" r="15" />
      </g>
      <circle cx="100" cy="88" r="42" fill="#565B66" />
      <ellipse cx="100" cy="102" rx="25" ry="17" fill="#6A707B" />
      {sleepy ? (
        <path d="M73 88q9 6 18 0M109 88q9 6 18 0" stroke="#24252A" stroke-width="2.6" fill="none" stroke-linecap="round" />
      ) : (
        <>
          <circle cx="82" cy="86" r="10" fill="#E39A45" />
          <circle cx="118" cy="86" r="10" fill="#E39A45" />
          <ellipse cx="82" cy="86" rx="4" ry="7" fill="#24252A" />
          <ellipse cx="118" cy="86" rx="4" ry="7" fill="#24252A" />
          <circle cx="85" cy="82" r="2.2" fill="#fff" />
          <circle cx="121" cy="82" r="2.2" fill="#fff" />
        </>
      )}
      <path d="M95 99h10l-5 5z" fill="#B08C94" />
      <path d="M100 104v3M94 109q6 4 12 0" stroke="#24252A" stroke-width="2" fill="none" stroke-linecap="round" />
      <path d="M72 103l-18-3M72 108l-18 3M128 103l18-3M128 108l18 3" stroke="#A3A8B2" stroke-width="1.6" stroke-linecap="round" />
    </svg>
  );
}

const HEART = 'M50 88C20 68 4 50 4 30 4 16 15 6 28 6c9 0 17 5 22 13C55 11 63 6 72 6c13 0 24 10 24 24 0 20-16 38-46 58z';

/** Corazón que se llena con la nota del día (huellitas). */
export function HeartMeter({ score, max }: { score: number; max: number }) {
  const h = (88 * Math.min(score, 100)) / 100;
  return (
    <div class="heart" role="meter" aria-label="Huellitas de hoy" aria-valuemin={0} aria-valuemax={max} aria-valuenow={score}>
      <svg viewBox="0 0 100 92" aria-hidden="true">
        <defs><clipPath id="heart-clip"><path d={HEART} /></clipPath></defs>
        <path d={HEART} fill="#FBE3EA" />
        <rect class="heart-fill" x="0" y={90 - h} width="100" height={h} fill={score >= 100 ? '#F08AA3' : '#F4A3B5'} clip-path="url(#heart-clip)" />
        <path d={HEART} fill="none" stroke="#E58AA0" stroke-width="2.5" />
      </svg>
      <div class="heart-n"><b>{score}</b><span>huellitas</span></div>
    </div>
  );
}

export const HeartIcon = ({ size = 20, fill = '#F4A3B5' }: { size?: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z" fill={fill} /></svg>
);

export const PAW = 'M12 13.5c-3 0-5 2.2-5 4.2s2 2.3 5 2.3 5-.3 5-2.3-2-4.2-5-4.2zM6.5 9.5a1.8 2.2 0 1 0 .01 0M17.5 9.5a1.8 2.2 0 1 0 .01 0M9.8 5.5a1.8 2.2 0 1 0 .01 0M14.2 5.5a1.8 2.2 0 1 0 .01 0';
export const PawIcon = ({ size = 20, fill = '#fff' }: { size?: number; fill?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={PAW} fill={fill} /></svg>
);

/** Icono de la app: corazón rosa con una huellita, sobre crema. */
export const AppIcon = ({ size = 36 }: { size?: number }) => (
  <svg width={size} height={size} viewBox="0 0 512 512" aria-hidden="true">
    <rect width="512" height="512" rx="112" fill="#FFF3E6" />
    <path d="M256 430C130 350 70 280 70 190c0-60 46-104 104-104 36 0 66 18 82 46 16-28 46-46 82-46 58 0 104 44 104 104 0 90-60 160-186 240z" fill="#F4A3B5" />
    <g fill="#FFF7EE" transform="translate(156 150) scale(8.4)"><path d={PAW} /></g>
  </svg>
);

// Iconos de trazo de cada hábito (los añadidos a mano llevan una estrella)
const HABIT_ICON: Record<string, string> = {
  mad: 'M4 18h16M7 18a5 5 0 0 1 10 0M12 5v4M4.5 10.5l2 2M19.5 10.5l-2 2',
  ikigai: 'M9 14a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM15 14a5 5 0 1 1 0-10 5 5 0 0 1 0 10zM12 20a5 5 0 1 1 0-10 5 5 0 0 1 0 10z',
  extra: 'M12 21a8 8 0 1 0 0-16 8 8 0 0 0 0 16zM12 9v8M8 13h8M10 2h4',
  vasos: 'M6 4h12l-1.6 16H7.6zM6.8 11c1.7-1.2 3.5-1.2 5.2 0s3.5 1.2 5.2 0',
  humor: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8 14c1 1.7 2.3 2.5 4 2.5s3-.8 4-2.5M9 9.5v.01M15 9.5v.01',
  resp: 'M3 9h11a3 3 0 1 0-3-3M3 13h15a3 3 0 1 1-3 3M3 17h7',
  compras: 'M5 8h14l-1 12H6zM9 8V7a3 3 0 0 1 6 0v1M9.5 12l5 5M14.5 12l-5 5',
  estudio: 'M2 9l10-5 10 5-10 5zM6 11.5V16c3.5 2.7 8.5 2.7 12 0v-4.5M22 9v6',
  tv: 'M4 7h16v11H4zM8 21h8M8 3l4 4 4-4',
  unas: 'M9 11h6v9H9zM10 11V5a2 2 0 0 1 4 0v6M9 15h6',
  pelo: 'M4 6h16v5H4zM6 11v8M9 11v8M12 11v8M15 11v8M18 11v8',
  maq: 'M9 12h6v9H9zM10 12V7l4-3v8M9 16h6',
  casa: 'M4 11l8-7 8 7M6 10v10h12V10M10 20v-6h4v6',
  org: 'M6 4h12v17H6zM9 3h6v3H9zM9 11l1.5 1.5L13 10M9 16.5h6',
  remedios: 'M7.5 20.5a4.9 4.9 0 0 1-4-8.3l8.7-8.7a4.9 4.9 0 0 1 7 7l-8.7 8.7a4.9 4.9 0 0 1-3 1.3zM8 8l8 8',
  dientes: 'M12 6c-2-2-7-2.5-7 3 0 4 1.5 5 2 9 .3 2.5 2.5 2.5 3 0 .3-2 .5-4 2-4s1.7 2 2 4c.5 2.5 2.7 2.5 3 0 .5-4 2-5 2-9 0-5.5-5-5-7-3z',
  planos: 'M4 20V4l16 16zM8 16v-3l3 3z',
  conc: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16.5a4.5 4.5 0 1 0 0-9 4.5 4.5 0 0 0 0 9zM12 12v.01',
  paz: 'M20 5c-9 0-14 4-14 9 0 3 2 5 5 5 6 0 9-6 9-14zM4 21c2-5 6-8 11-10',
  hablar: 'M4 5h16v11h-8l-4 4v-4H4zM12 13.2s-3-1.7-3-3.7c0-1.5 2-2 3-.6 1-1.400 3-.9 3 .6 0 2-3 3.7-3 3.7z',
  aer: 'M3 12h4l2-4 3 8 2-4h7',
  fue: 'M6 8v8M3 10v4M18 8v8M21 10v4M6 12h12',
  jupi: PAW,
  relax: 'M12 20c-4 0-7-3-7-7 3 0 5 1 7 3 2-2 4-3 7-3 0 4-3 7-7 7zM12 16c-2-2-2-6 0-9 2 3 2 7 0 9z',
  lec: 'M4 5h6a2 2 0 0 1 2 2v12a2 2 0 0 0-2-2H4zM20 5h-6a2 2 0 0 0-2 2v12a2 2 0 0 1 2-2h6z',
  movil: 'M8 3h8a1 1 0 0 1 1 1v16a1 1 0 0 1-1 1H8a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1zM11 18h2',
  aco: 'M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z',
  agua: 'M12 3c3 4 6 7.5 6 11a6 6 0 0 1-12 0c0-3.5 3-7 6-11z',
  hid: 'M5 11a4 4 0 0 1 2-7h10a4 4 0 0 1 2 7v8H5z',
  papa: 'M10 20s-6-4-6-9a3.5 3.5 0 0 1 6-1.8A3.5 3.5 0 0 1 16 11c0 5-6 9-6 9zM19 3v5M16.5 5.5h5',
  papas: 'M12 20s-7-4.5-7-10a4 4 0 0 1 7-2 4 4 0 0 1 7 2c0 5.5-7 10-7 10z',
};
const STAR = 'm12 3 2.6 5.6 6 .8-4.4 4.2 1.1 6L12 16.7 6.7 19.6l1.1-6-4.4-4.2 6-.8z';
export const habitIcon = (id: string) => HABIT_ICON[id] ?? STAR;
export const StrokeIcon = ({ d, size = 20, color = '#4B3550' }: { d: string; size?: number; color?: string }) => (
  <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><path d={d} fill="none" stroke={color} stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" /></svg>
);
