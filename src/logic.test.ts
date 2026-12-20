import { describe, it, expect } from 'vitest';
import { emptyData, dayScore, rankFor, addDays, weekStart, isoWeek, Data, Day } from './model';
import { streaks, levelInfo, weeklyProgress, achievements } from './stats';
import { mergeData, serialize, parse } from './merge';

const full = (pts: number): Day => ({ h: Object.fromEntries(['mad','sol','ayu','azu','hid','alc','lec','abs','fue','aer'].map((id) => [id, { o: 'x', p: pts }])), u: 1 });

describe('puntuación', () => {
  it('nota 0-100 y hábitos sin marcar cuentan 0', () => {
    const c = emptyData().config;
    expect(dayScore(full(10), c)).toBe(100);
    expect(dayScore({ h: { mad: { o: 'lt7', p: 10 } }, u: 1 }, c)).toBe(10);
    expect(dayScore(undefined, c)).toBe(0);
  });
  it('rangos', () => {
    expect(rankFor(39).rank.name).toBe('APRENDIZ');
    expect(rankFor(75).rank.name).toBe('ÉLITE');
    expect(rankFor(75).next?.name).toBe('LEGENDARIO');
    expect(rankFor(95).next).toBeUndefined();
  });
});

describe('fechas', () => {
  it('semanas empiezan en lunes', () => {
    expect(weekStart('2026-12-20')).toBe('2026-12-14');
    expect(addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(isoWeek('2026-12-20')).toBe(51);
  });
});

describe('rachas', () => {
  const today = '2026-12-20';
  const mk = (keys: string[], pts = 8): Data => { const d = emptyData(); keys.forEach((k) => { d.days[k] = full(pts); }); return d; };
  it('cuenta días seguidos y hoy no rompe', () => {
    const d = mk(['2026-12-17', '2026-12-18', '2026-12-19']);
    expect(streaks(d, today).current).toBe(3);
  });
  it('un fallo por semana usa el comodín', () => {
    const d = mk(['2026-12-15', '2026-12-16', '2026-12-18', '2026-12-19']);
    const s = streaks(d, today);
    expect(s.current).toBe(4);
    expect(s.wildcardUsed).toBe(true);
  });
  it('dos fallos seguidos rompen la racha', () => {
    const d = mk(['2026-12-14', '2026-12-15', '2026-12-18', '2026-12-19']);
    expect(streaks(d, today).current).toBe(2);
    expect(streaks(d, today).best).toBe(2);
  });
  it('días por debajo del umbral no cuentan', () => {
    const d = mk(['2026-12-18', '2026-12-19'], 3);
    expect(streaks(d, today).current).toBe(0);
  });
});

describe('nivel y objetivos', () => {
  it('niveles', () => {
    expect(levelInfo(0).level).toBe(1);
    expect(levelInfo(100).level).toBe(2);
    expect(levelInfo(299).level).toBe(2);
    expect(levelInfo(300).level).toBe(3);
  });
  it('objetivos semanales', () => {
    const d = emptyData();
    ['2026-12-14', '2026-12-15', '2026-12-16'].forEach((k) => { d.days[k] = { h: { fue: { o: 'si', p: 10 } }, u: 1 }; });
    const fue = weeklyProgress(d, '2026-12-20').find((w) => w.goal.habit === 'fue')!;
    expect(fue.count).toBe(3);
    expect(fue.met).toBe(true);
  });
  it('logros', () => {
    const d = emptyData();
    d.days['2026-12-19'] = full(10);
    const a = achievements(d, '2026-12-20');
    expect(a.find((x) => x.id === 'primer')!.done).toBe(true);
    expect(a.find((x) => x.id === 'perfect')!.done).toBe(true);
    expect(a.find((x) => x.id === 'racha7')!.done).toBe(false);
  });
});

describe('sincronización', () => {
  it('gana la versión más reciente de cada día', () => {
    const a = emptyData(); const b = emptyData();
    a.days['2026-12-19'] = { h: { mad: { o: 'lt7', p: 10 } }, u: 5 };
    b.days['2026-12-19'] = { h: { mad: { o: 'gt10', p: 1 } }, u: 3 };
    b.days['2026-12-18'] = { h: {}, note: 'remoto', u: 1 };
    const m = mergeData(a, b);
    expect(m.days['2026-12-19'].h.mad.p).toBe(10);
    expect(m.days['2026-12-18'].note).toBe('remoto');
  });
  it('serializa de forma estable y se puede volver a leer', () => {
    const a = emptyData();
    a.days['2026-12-19'] = { u: 2, note: 'ñandú «día»', h: { sol: { p: 7, o: '10-30' } } };
    const text = serialize(a);
    expect(serialize(parse(text))).toBe(text);
    expect(parse(text).days['2026-12-19'].note).toBe('ñandú «día»');
  });
});
