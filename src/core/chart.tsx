// Gráfica de líneas sencilla en SVG (nota del día, peso, tensión…).
import { shortDate } from './model';

export type Series = { values: (number | null)[]; color: string; width?: number; dash?: string; dots?: boolean };

export function movingAvg(vals: (number | null)[], n = 7): (number | null)[] {
  return vals.map((_, i) => {
    const w = vals.slice(Math.max(0, i - n + 1), i + 1).filter((x): x is number => x != null);
    return w.length ? w.reduce((a, b) => a + b, 0) / w.length : null;
  });
}

export function LineChart({ series, keys, min, max, height = 150, goal, unit = '', connect = false, grid = '#24305A', goalColor = '#5BE08C' }: { series: Series[]; keys: string[]; min: number; max: number; height?: number; goal?: number; unit?: string; connect?: boolean; grid?: string; goalColor?: string }) {
  const W = 300;
  const n = keys.length;
  const x = (i: number) => (n <= 1 ? W / 2 : (i / (n - 1)) * W);
  const y = (v: number) => height - ((v - min) / (max - min || 1)) * height;
  const paths = series.map((s) => {
    let d = '';
    let pen = false;
    s.values.forEach((v, i) => {
      if (v == null) { if (!connect) pen = false; return; }
      d += `${pen ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)} `;
      pen = true;
    });
    return { d, s };
  });
  const dots = series.flatMap((s, si) => (s.dots ?? (si === 0 && n <= 31)) ? s.values.map((v, i) => (v == null ? null : { cx: x(i), cy: y(v), c: s.color })).filter(Boolean) as { cx: number; cy: number; c: string }[] : []);
  const ticks = [max, (max + min) / 2, min];
  return (
    <div class="chart" style={{ paddingLeft: '28px' }}>
      {ticks.map((t) => <span class="ylab" style={{ top: `${(y(t) / height) * 100}%` }} key={t}>{(Math.round(t * 10) / 10).toLocaleString('es-ES')}{unit}</span>)}
      <svg viewBox={`0 0 ${W} ${height}`} height={height} preserveAspectRatio="none" aria-hidden="true">
        {ticks.map((t) => <line key={t} x1="0" x2={W} y1={y(t)} y2={y(t)} stroke={grid} stroke-width="1" vector-effect="non-scaling-stroke" />)}
        {goal != null && goal >= min && goal <= max ? <line x1="0" x2={W} y1={y(goal)} y2={y(goal)} stroke={goalColor} stroke-dasharray="6 5" stroke-width="1.5" vector-effect="non-scaling-stroke" /> : null}
        {paths.map((p, i) => <path key={i} d={p.d} fill="none" stroke={p.s.color} stroke-width={p.s.width ?? 2.5} stroke-dasharray={p.s.dash} stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke" />)}
      </svg>
      {dots.length ? (
        <svg viewBox={`0 0 ${W} ${height}`} height={height} preserveAspectRatio="none" style={{ position: 'absolute', top: 0, left: '28px', width: 'calc(100% - 28px)' }} aria-hidden="true">
          {dots.map((d, i) => <line key={i} x1={d.cx} x2={d.cx + 0.01} y1={d.cy} y2={d.cy} stroke={d.c} stroke-width="7" stroke-linecap="round" vector-effect="non-scaling-stroke" />)}
        </svg>
      ) : null}
      <div class="xlabs" style={{ paddingLeft: 0 }}><span>{shortDate(keys[0])}</span>{n > 2 ? <span>{shortDate(keys[Math.floor(n / 2)])}</span> : null}<span>{shortDate(keys[n - 1])}</span></div>
    </div>
  );
}

