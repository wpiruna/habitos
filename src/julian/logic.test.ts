import { describe, it, expect } from 'vitest';
import { dayBonus, maxScore, emptyData, dayScore, addDays, weekStart, isoWeek, Data, Day, normalizeData, toggleOption, isPicked, maxPts, linkedEntries } from '../core/model';
import { setProfile } from '../core/profile';
import { julian, rankFor, CONFIG_VERSION, GROUPS } from './profile';
import { streaks, levelInfo, weeklyProgress, achievements } from '../core/stats';
import { restOn, scoreOn, shareOn } from '../core/rest';
import { mergeData, serialize, parse } from '../core/merge';

setProfile(julian);

const full = (pts: number): Day => ({ h: Object.fromEntries(['mad','aco','sol','solm','ayu','azu','hid','alc','lec','abs','fue','aer'].map((id) => [id, { o: 'x', p: pts }])), u: 1 });

describe('puntuación', () => {
  it('nota 0-100 y hábitos sin marcar cuentan 0', () => {
    const c = emptyData().config;
    expect(dayScore(full(10), c)).toBe(110); // 100 + 10 de plus de sol
    expect(dayScore({ h: { mad: { o: 'lt7', p: 10 } }, u: 1 }, c)).toBe(10); // 10 de 100 puntos posibles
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

describe('cambios v2: ritmos circadianos, sol y aeróbico', () => {
  it('secciones renombradas y hábitos nuevos por defecto', () => {
    expect(GROUPS.find((g) => g.id === 'despertar')!.label).toBe('Ritmos circadianos');
    expect(GROUPS.find((g) => g.id === 'combustible')!.label).toBe('Alimentación');
    const ids = emptyData().config.habits.map((h) => h.id);
    expect(ids.slice(0, 4)).toEqual(['mad', 'aco', 'sol', 'solm']);
  });
  it('sol por momentos: cada tramo marcado suma', () => {
    const h = emptyData().config.habits.find((x) => x.id === 'solm')!;
    const op = (id: string) => h.options.find((o) => o.id === id)!;
    expect(maxPts(h)).toBe(4);
    let e = toggleOption(h, undefined, op('manana'));
    e = toggleOption(h, e, op('tarde'));
    expect(e).toEqual({ o: 'manana,tarde', p: 3 });
    expect(isPicked(h, e, 'manana') && isPicked(h, e, 'tarde') && !isPicked(h, e, 'mediodia')).toBe(true);
    e = toggleOption(h, e, op('manana'));
    e = toggleOption(h, e, op('tarde'));
    expect(e).toBeUndefined();
  });
  it('«Nada» en el momento del sol es excluyente y vale 0', () => {
    const h = emptyData().config.habits.find((x) => x.id === 'solm')!;
    const op = (id: string) => h.options.find((o) => o.id === id)!;
    let e = toggleOption(h, undefined, op('manana'));
    e = toggleOption(h, e, op('mediodia'));
    e = toggleOption(h, e, op('nada'));
    expect(e).toEqual({ o: 'nada', p: 0 });
    e = toggleOption(h, e, op('tarde'));
    expect(e).toEqual({ o: 'tarde', p: 1 });
    expect(toggleOption(h, { o: 'nada', p: 0 }, op('nada'))).toBeUndefined();
  });
  it('sin sol, el momento del día se marca solo como «Nada»', () => {
    const c = emptyData().config;
    const sol = c.habits.find((x) => x.id === 'sol')!;
    expect(linkedEntries(c, sol, { o: 'nada', p: 1 })).toEqual({ solm: { o: 'nada', p: 0 } });
    expect(linkedEntries(c, sol, { o: '15-45', p: 4 })).toEqual({});
    expect(linkedEntries(c, sol, undefined)).toEqual({});
    c.habits.find((x) => x.id === 'solm')!.active = false;
    expect(linkedEntries(c, sol, { o: 'nada', p: 1 })).toEqual({});
  });
  it('v3: añade «Nada» al momento del sol de una configuración v2 sin tocar lo demás', () => {
    const old: any = emptyData();
    old.config.cv = 2;
    old.config.u = 5;
    const sm = old.config.habits.find((h: any) => h.id === 'solm');
    sm.options = sm.options.filter((o: any) => o.id !== 'nada');
    sm.label = 'Momento del sol';
    old.config.weeklyGoals = [{ id: 'wg-aer', habit: 'aer', minPts: 8, times: 2 }];
    const m = normalizeData(JSON.parse(JSON.stringify(old)));
    const solm = m.config.habits.find((h) => h.id === 'solm')!;
    expect(solm.options.map((o) => o.id)).toEqual(['nada', 'manana', 'mediodia', 'tarde']);
    expect(solm.label).toBe('Momento del sol');
    expect(m.config.weeklyGoals[0].minPts).toBe(8);
    expect(m.config.habits.length).toBe(12);
    expect(m.config.cv).toBe(CONFIG_VERSION);
  });
  it('aeróbico en tramos de 30 min a 1 h 30, con minutos', () => {
    const h = emptyData().config.habits.find((x) => x.id === 'aer')!;
    expect(h.options.map((o) => o.v)).toEqual([0, 30, 60, 90]);
    expect(toggleOption(h, undefined, h.options[3])).toEqual({ o: '90m', p: 10, v: 90 });
  });
  it('migra una configuración antigua sin perder días ni ajustes', () => {
    const old: any = emptyData();
    old.config.cv = undefined;
    old.config.u = 5;
    old.config.habits = old.config.habits.filter((h: any) => h.id !== 'aco' && h.id !== 'solm');
    old.config.habits.find((h: any) => h.id === 'lec').label = 'Leer';
    old.config.habits.find((h: any) => h.id === 'aer').options = [{ id: '30', label: '30′', pts: 7, v: 30 }];
    old.days['2026-12-19'] = { h: { sol: { o: 'gt30', p: 10 } }, u: 3 };
    const m = normalizeData(JSON.parse(JSON.stringify(old)));
    expect(m.config.cv).toBe(CONFIG_VERSION);
    expect(m.config.u).toBeGreaterThan(5);
    expect(m.config.habits.map((h) => h.id).slice(0, 4)).toEqual(['mad', 'aco', 'sol', 'solm']);
    expect(m.config.habits.find((h) => h.id === 'lec')!.label).toBe('Leer');
    expect(m.config.habits.find((h) => h.id === 'aer')!.options.length).toBe(4);
    expect(m.days['2026-12-19'].h.sol.p).toBe(10);
    // ya migrada: no vuelve a cambiar
    expect(normalizeData(JSON.parse(JSON.stringify(m))).config.u).toBe(m.config.u);
  });
});

describe('reiniciar un día', () => {
  it('el día vacío más reciente gana al sincronizar y no vuelven los datos', () => {
    const remote = emptyData();
    remote.days['2026-12-20'] = { h: { mad: { o: '7-8', p: 7 } }, weight: 78.4, note: 'prueba', u: 100 };
    const local = emptyData();
    local.days['2026-12-20'] = { h: {}, u: 200 };
    for (const m of [mergeData(local, remote), mergeData(remote, local)]) {
      const d = parse(serialize(m)).days['2026-12-20'];
      expect(d.h).toEqual({});
      expect(d.weight).toBeUndefined();
      expect(d.note).toBeUndefined();
      expect(dayScore(d, m.config)).toBe(0);
    }
  });
});

describe('copias dañadas', () => {
  it('descarta lo que no es válido sin romperse', () => {
    const d = normalizeData({
      config: { habits: [{ id: 'x', label: 'X', group: 'raro', options: [{ id: 'a', label: 'A', pts: 1 }, { id: 'b', label: 'B', pts: 'mucho' }] }, { nope: 1 }],
        weeklyGoals: [null, { id: 'g', habit: 'x', minPts: 5, times: 3 }], threshold: 500, activities: ['Bici', 3] },
      days: {
        '2026-12-20': { h: { mad: { o: 'lt7', p: 10 }, bad: { o: 3 }, nul: null }, weight: 'x', bp: { s: 120 }, goals: [{ text: 'ok' }, 5], note: 7, u: 'ayer' },
        'basura': { h: {} },
      },
    });
    expect([d.config.habits[0].id, d.config.habits[0].group, d.config.habits[0].options.length]).toEqual(['x', 'mente', 1]);
    expect(d.config.threshold).toBe(60);
    expect(d.config.activities).toEqual(['Bici']);
    expect(d.config.weeklyGoals.length).toBe(1);
    const day = d.days['2026-12-20'];
    expect(day.h).toEqual({ mad: { o: 'lt7', p: 10 } });
    expect(day.weight).toBeUndefined();
    expect(day.bp).toBeUndefined();
    expect(day.goals!.length).toBe(1);
    expect(day.note).toBeUndefined();
    expect(day.u).toBe(0);
    expect(d.days['basura']).toBeUndefined();
  });
});

describe('el sol es un plus', () => {
  const others = { mad: { o: 'lt7', p: 10 }, aco: { o: 'lt22', p: 10 }, ayu: { o: 'gt17', p: 10 }, azu: { o: 'nada', p: 10 }, hid: { o: 'nada', p: 10 },
    alc: { o: 'nada', p: 10 }, lec: { o: 'gt60', p: 10 }, abs: { o: 'si', p: 10 }, fue: { o: 'si', p: 10 }, aer: { o: '90m', p: 10, v: 90 } };
  it('sin sol se puede tener un día perfecto (100)', () => {
    const c = emptyData().config;
    expect(dayScore({ h: { ...others }, u: 1 }, c)).toBe(100);
    expect(dayScore({ h: { ...others, sol: { o: 'nada', p: 0 }, solm: { o: 'nada', p: 0 } }, u: 1 }, c)).toBe(100);
  });
  it('el sol suma hasta 10 puntos encima: tiempo 6 + momento 4', () => {
    const c = emptyData().config;
    expect(maxScore(c)).toBe(110);
    const d = { h: { ...others, sol: { o: 'gt90', p: 6 }, solm: { o: 'manana,mediodia,tarde', p: 4 } }, u: 1 };
    expect(dayBonus(d, c)).toBe(10);
    expect(dayScore(d, c)).toBe(110);
    expect(dayScore({ h: { sol: { o: '45-90', p: 4 }, solm: { o: 'manana', p: 2 } }, u: 1 }, c)).toBe(6);
  });
  it('v4: pasa los días guardados a la escala nueva del sol', () => {
    const old: any = emptyData();
    old.config.cv = 3;
    const sol = old.config.habits.find((h: any) => h.id === 'sol');
    const solm = old.config.habits.find((h: any) => h.id === 'solm');
    delete sol.bonus; delete solm.bonus; delete sol.hint;
    sol.options = [{ id: 'nada', label: 'Nada', pts: 1 }, { id: '15-45', label: '15–45′', pts: 4 }, { id: '45-90', label: '45–90′', pts: 7 }, { id: 'gt90', label: '>90′', pts: 10 }];
    solm.options = [{ id: 'nada', label: 'Nada', pts: 0, x: true }, { id: 'manana', label: 'Mañana', pts: 4 }, { id: 'mediodia', label: 'Mediodía', pts: 3 }, { id: 'tarde', label: 'Tarde', pts: 3 }];
    solm.hint = 'Puedes marcar varios: cada tramo suma';
    solm.label = 'Momento solar';
    old.days['2026-12-19'] = { h: { ...others, sol: { o: 'gt90', p: 10 }, solm: { o: 'manana,tarde', p: 7 } }, u: 5 };
    const m = normalizeData(JSON.parse(JSON.stringify(old)));
    const ns = m.config.habits.find((h) => h.id === 'sol')!;
    const nm = m.config.habits.find((h) => h.id === 'solm')!;
    expect([ns.bonus, nm.bonus]).toEqual([true, true]);
    expect(ns.options.map((o) => o.pts)).toEqual([0, 2, 4, 6]);
    expect(nm.options.map((o) => o.pts)).toEqual([0, 2, 1, 1]);
    expect(nm.label).toBe('Momento solar');
    expect(nm.hint).toContain('Plus');
    expect(m.days['2026-12-19'].h.sol.p).toBe(6);
    expect(m.days['2026-12-19'].h.solm.p).toBe(3);
    expect(m.days['2026-12-19'].u).toBe(5);
    expect(dayScore(m.days['2026-12-19'], m.config)).toBe(109);
    // otra vez: no cambia nada
    const again = normalizeData(JSON.parse(JSON.stringify(m)));
    expect(again.config.u).toBe(m.config.u);
    expect(again.days['2026-12-19']).toEqual(m.days['2026-12-19']);
  });
});

describe('descanso entre entrenamientos', () => {
  const E = (o: string, p: number) => ({ o, p });
  // Todo perfecto menos el entrenamiento
  const base = () => Object.fromEntries(emptyData().config.habits.filter((h) => !h.bonus && !h.rest).map((h) => {
    const o = h.options.reduce((a, b) => (b.pts > a.pts ? b : a));
    return [h.id, E(o.id, h.multi ? maxPts(h) : o.pts)];
  }));
  const si = E('si', 10);
  const no = E('no', 1);
  const make = (days: Record<string, Record<string, { o: string; p: number }>>) => {
    const d = emptyData();
    for (const [k, h] of Object.entries(days)) d.days[k] = { h: { ...base(), ...h }, u: 1 };
    return d;
  };
  // 2026-12-14 es lunes. Se mira un solo entrenamiento cada vez: los otros se desactivan
  const only = (d: ReturnType<typeof make>, id = 'fue') => { d.config.habits.forEach((h) => { if (h.rest && h.id !== id) h.active = false; }); return d; };

  it('día siguiente 0, a los dos días la mitad, después entero', () => {
    const d = only(make({ '2026-12-14': { fue: si }, '2026-12-15': {}, '2026-12-16': {}, '2026-12-17': {} }));
    expect(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17'].map((k) => scoreOn(d, k))).toEqual([100, 100, Math.round(7000 / 75), Math.round(7000 / 80)]);
    expect(restOn(d, '2026-12-15').get('fue')).toEqual({ w: 0, free: false });
    expect(restOn(d, '2026-12-16').get('fue')).toEqual({ w: 0.5, free: false });
    expect(restOn(d, '2026-12-17').has('fue')).toBe(false);
    d.days['2026-12-16'].h.fue = si;
    expect(scoreOn(d, '2026-12-16')).toBe(100);
    // Marcar «No» no es entrenar
    expect(restOn(only(make({ '2026-12-14': { fue: no } })), '2026-12-15').size).toBe(0);
  });
  it('entrenar en día de descanso ni puntúa ni resta, y el descanso vuelve a empezar', () => {
    const d = only(make({ '2026-12-14': { fue: si }, '2026-12-15': { fue: si } }));
    d.config.weeklyGoals = [];
    expect(scoreOn(d, '2026-12-15')).toBe(100);
    expect(restOn(d, '2026-12-16').get('fue')!.w).toBe(0);
  });
  it('con el objetivo de la semana cumplido no resta hasta el lunes, y hacerlo suma', () => {
    const d = only(make({ '2026-12-14': { fue: si }, '2026-12-17': { fue: si }, '2026-12-19': {}, '2026-12-20': { mad: E('x', 0) }, '2026-12-21': {} }));
    d.config.weeklyGoals = [{ id: 'g', habit: 'fue', minPts: 10, times: 2 }];
    expect(scoreOn(d, '2026-12-19')).toBe(100);
    expect(restOn(d, '2026-12-20').get('fue')).toEqual({ w: 1, free: true });
    const sin = scoreOn(d, '2026-12-20');
    d.days['2026-12-20'].h.fue = si;
    expect(scoreOn(d, '2026-12-20')).toBeGreaterThan(sin);
    delete d.days['2026-12-20'].h.fue;
    expect(restOn(d, '2026-12-21').size).toBe(0);
    // Lo que se haga después no cambia un día pasado
    expect(restOn(d, '2026-12-16').get('fue')).toEqual({ w: 0.5, free: false });
  });
  it('el reparto que se enseña en cada hábito suma la nota', () => {
    const d = make({ '2026-12-21': { aer: E('1h', 8), fue: no, abs: no }, '2026-12-22': { fue: si, abs: si, aer: no }, '2026-12-23': { fue: no, abs: no, aer: no, mad: E('x', 7) } });
    const s = shareOn(d, '2026-12-23');
    expect(s).toEqual({ x: 100 / 75, pts: 25 });
    expect(Math.round((67 + 0.5) * s.x)).toBe(scoreOn(d, '2026-12-23'));
    expect(shareOn(d, '2026-12-21')).toEqual({ x: 1, pts: 0 });
    expect(shareOn(d, '2026-12-24').x).toBeGreaterThan(1); // también antes de marcar nada
  });
  it('de v4 a v5: solo se añade el descanso, igual en todos los dispositivos', () => {
    const old = emptyData();
    old.config.cv = 4; old.config.u = 500;
    old.config.habits = old.config.habits.map(({ rest, ...h }) => (h.id === 'fue' ? { ...h, label: 'Pesas' } : h));
    const m = normalizeData(JSON.parse(JSON.stringify(old)));
    expect(m.config).toMatchObject({ cv: 5, u: 501 });
    expect(m.config.habits.filter((h) => h.rest).map((h) => h.id).sort()).toEqual(['abs', 'aer', 'fue']);
    expect(m.config.habits.map(({ rest, ...h }) => h)).toEqual(old.config.habits);
    expect(m.config.weeklyGoals).toEqual(old.config.weeklyGoals);
  });
});
