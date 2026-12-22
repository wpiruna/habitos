import { describe, it, expect } from 'vitest';
import { emptyData, dayScore, maxScore, maxPts, normalizeData, toggleOption, signed, goalLevel, todayKey, addDays } from '../core/model';
import { achievements, streaks, weeklyProgress } from '../core/stats';
import { mergeData, mergeFirst, serialize, parse } from '../core/merge';
import { splitTodos, mergeTodos, DAY_MS } from '../core/todos';
import { setProfile } from '../core/profile';
import { carol, moodFor, levelName, dayLevel, GROUPS } from './profile';
import { julian } from '../julian/profile';

setProfile(carol);

const best = () => Object.fromEntries(emptyData().config.habits.map((h) => {
  if (h.multi) return [h.id, { o: h.options.map((o) => o.id).join(','), p: maxPts(h) }];
  const o = [...h.options].sort((a, b) => b.pts - a.pts)[0];
  return [h.id, { o: o.id, p: o.pts }];
}));

describe('Hábitos Carol', () => {
  it('30 hábitos con los puntos de Carol', () => {
    const c = emptyData().config;
    expect(c.habits.length).toBe(30);
    const total = (g: string) => c.habits.filter((h) => h.group === g).reduce((s, h) => s + maxPts(h), 0);
    // Los totales de su lista: suman 100
    expect(GROUPS.map((g) => [g.id, total(g.id)])).toEqual([
      ['levantarse', 5], ['cuerpo', 26], ['calma', 20], ['mente', 8], ['cuidado', 5], ['casa', 4], ['carino', 13], ['tareas', 19]]);
    expect(c.habits.reduce((s, h) => s + maxPts(h), 0)).toBe(100);
    const p = (id: string) => c.habits.find((h) => h.id === id)!.options.map((o) => o.pts);
    expect({ mad: p('mad'), aer: p('aer'), fue: p('fue'), vasos: p('vasos'), hid: p('hid'), movil: p('movil'), tv: p('tv'), aco: p('aco'), paz: p('paz'), hablar: p('hablar'), remedios: p('remedios') }).toEqual({
      mad: [4, 2, 0], aer: [0, 2, 6, 7], fue: [0, 2, 6, 7], vasos: [1, 2], hid: [3, 2, 1, 0], movil: [7, 5, 0, 0], tv: [3, 2, 0], aco: [10, 8, 6, 4, 0], paz: [1, -10], hablar: [1, -2], remedios: [0, 0] });
    expect(new Set(c.habits.map((h) => h.id)).size).toBe(30);
    expect(maxScore(c)).toBe(100);
    expect(dayScore({ h: best(), u: 1 }, c)).toBe(100);
  });
  it('los puntos negativos restan, sin bajar de 0', () => {
    const c = emptyData().config;
    const h = { ...best(), paz: { o: 'si', p: -10 } };
    expect(dayScore({ h, u: 1 }, c)).toBe(100 - 11);
    expect(dayScore({ h: { paz: { o: 'si', p: -10 } }, u: 1 }, c)).toBe(0);
    expect([signed(4), signed(0), signed(-20)]).toEqual(['+4', '0', '−20']);
    expect(moodFor(0, true, 1).text).toContain('acurrucan');
  });
  it('metas semanales: Los remedios cuentan solo si es Sí, aunque no den puntos', () => {
    const d = emptyData();
    expect(d.config.weeklyGoals.length).toBe(25);
    expect(d.config.weeklyGoals.every((g) => g.times <= 7 && d.config.habits.some((h) => h.id === g.habit))).toBe(true);
    d.days['2026-12-14'] = { h: { remedios: { o: 'si', p: 0 }, aer: { o: 'lt20', p: 2 } }, u: 1 };
    d.days['2026-12-15'] = { h: { remedios: { o: 'no', p: 0 }, aer: { o: 'no', p: 0 } }, u: 1 };
    const w = (id: string) => weeklyProgress(d, '2026-12-16').find((x) => x.goal.habit === id)!;
    expect([w('remedios').count, w('remedios').times, w('aer').count, w('aer').times]).toEqual([1, 7, 1, 3]);
    const hab = (id: string) => d.config.habits.find((h) => h.id === id)!;
    expect(goalLevel(hab('remedios'))).toEqual({ minPts: 0, opt: 'si' });
    expect(goalLevel(hab('jupi'))).toEqual({ minPts: 4 });
  });
  it('de la lista de prueba a la definitiva: nada se pierde y los días pasados conservan su nota', () => {
    const yn = [{ id: 'no', label: 'No', pts: 1 }, { id: 'si', label: 'Sí', pts: 10 }];
    const old = (id: string, group: string, options: any[]) => ({ id, label: id, group, active: true, builtin: true, options });
    const habits = [old('fue', 'cuerpo', yn), old('jupi', 'carino', [{ id: 'no', label: 'No', pts: 1 }, { id: '30-60', label: '30–60′', pts: 8 }, { id: 'gt60', label: '>1 h', pts: 10 }]),
      old('agua', 'comida', [{ id: 'lt1', label: '<1 l', pts: 2 }, { id: 'gt2', label: '>2 l', pts: 10 }]), { ...old('yoga', 'calma', yn), builtin: undefined }];
    const h = { fue: { o: 'si', p: 10 }, jupi: { o: '30-60', p: 8 }, agua: { o: 'gt2', p: 10 }, yoga: { o: 'si', p: 10 } };
    const today = todayKey();
    const past = addDays(today, -1);
    const d = normalizeData({ v: 1, config: { habits, name: 'Carol', threshold: 50, cv: 2, u: 7, weeklyGoals: [{ id: 'x', habit: 'yoga', minPts: 10, times: 2 }] }, days: { [past]: { h, note: 'hola', u: 5 }, [today]: { h, u: 6 } } });
    expect(d.config).toMatchObject({ cv: 4, name: 'Carol', threshold: 60, u: 7 });
    expect(d.config.habits.length).toBe(31);
    expect(d.config.weeklyGoals.length).toBe(26);
    expect(d.days[past]).toMatchObject({ s: 95, note: 'hola', u: 5 });
    expect(dayScore(d.days[past], d.config)).toBe(95);
    expect(d.days[past].h).toEqual({ fue: { o: '20-30', p: 6 }, jupi: { o: 'si', p: 4 }, agua: { o: 'gt2', p: 10 }, yoga: { o: 'si', p: 10 } });
    expect(d.days[today].s).toBeUndefined();
    // Volver a leerlo no cambia nada más
    expect(serialize(parse(serialize(d)))).toBe(serialize(d));
  });
  it('la TV admite varias a la vez y suman', () => {
    const tv = emptyData().config.habits.find((h) => h.id === 'tv')!;
    const [yt, serie, peli] = tv.options;
    const dos = toggleOption(tv, toggleOption(tv, undefined, serie), yt);
    expect(dos).toEqual({ o: 'yt,serie', p: 5 });
    expect(toggleOption(tv, dos, peli)).toEqual({ o: 'yt,serie,peli', p: 5 });
  });
  it('de la lista 1.4 a la corregida', () => {
    const c = emptyData().config;
    const old = { ...c, cv: 3, habits: c.habits.map((h) => (h.id === 'fue' ? { ...h, options: [{ id: '20-40', label: '20–40′', pts: 6 }, { id: 'gt40', label: '>40′', pts: 7 }] } : h)) };
    const today = todayKey();
    const d = normalizeData({ v: 1, config: old, days: { [today]: { h: { fue: { o: 'gt40', p: 7 }, tv: { o: 'yt', p: 3 }, paz: { o: 'si', p: -20 }, aco: { o: '2230', p: 8 } }, u: 1 } } });
    expect(d.days[today].h).toEqual({ fue: { o: 'gt30', p: 7 }, tv: { o: 'yt', p: 3 }, paz: { o: 'si', p: -10 }, aco: { o: '2230', p: 8 } });
    expect(d.config.habits).toEqual(c.habits);
  });
  it('niveles del día y ánimo de Jupi y Paquita', () => {
    expect([0, 49, 50, 59, 60, 74, 75, 100].map((s) => dayLevel(s).label)).toEqual(['A mejorar', 'A mejorar', 'Regular', 'Regular', 'Día bueno', 'Día bueno', 'Excelente', 'Excelente']);
    expect(moodFor(0, true)).toMatchObject({ jupiSleepy: true, paquitaSleepy: true });
    expect(moodFor(59, true)).toMatchObject({ jupiSleepy: false, paquitaSleepy: true });
    expect(moodFor(60, true)).toMatchObject({ jupiSleepy: false, paquitaSleepy: false });
    expect(moodFor(100, true).text).toContain('perfecto');
    expect(levelName(1)).toBe('Semillita');
    expect(levelName(40)).toBe('Bosque de mimos');
  });
  it('rachas y postales con sus hábitos', () => {
    const d = emptyData();
    for (const k of ['2026-12-17', '2026-12-18', '2026-12-19']) d.days[k] = { h: best(), u: 1 };
    expect(streaks(d, '2026-12-20').current).toBe(3);
    const a = achievements(d, '2026-12-20');
    expect(a.find((x) => x.id === 'perfect')!.done).toBe(true);
    expect(a.find((x) => x.id === 'jupi')!.current).toBe(3);
  });
  it('una copia se lee y se vuelve a escribir igual, sin migraciones', () => {
    const d = emptyData();
    d.days['2026-12-20'] = { h: { jupi: { o: 'si', p: 4 } }, note: 'Parque con Jupi', u: 3 };
    const text = serialize(d);
    expect(serialize(parse(text))).toBe(text);
    expect(normalizeData(JSON.parse(text)).config.u).toBe(d.config.u);
    expect(mergeData(d, parse(text)).days['2026-12-20'].note).toBe('Parque con Jupi');
  });
  it('pendientes: las hechas duran dos semanas, luego desaparecen y no resucitan', () => {
    const now = Date.now();
    const t = (id: string, x: object = {}) => ({ id, text: id, c: 1, u: now - 20 * DAY_MS, ...x });
    const hecha = t('vieja', { done: now - 14 * DAY_MS, u: now - 14 * DAY_MS });
    const d = normalizeData({ days: {}, todos: [t('pan'), t('reciente', { done: now - 13.9 * DAY_MS }), hecha, { id: 'rota' }, t('vacia', { text: ' ' })] });
    const s = splitTodos(d.todos);
    expect([s.pending.map((x) => x.id), s.done.map((x) => x.id)]).toEqual([['pan'], ['reciente']]);
    // Otro dispositivo que la tenía aún pendiente no la devuelve a la lista
    expect(splitTodos(mergeTodos([t('vieja')], d.todos)).pending.map((x) => x.id)).toEqual(['pan']);
    expect(splitTodos(mergeTodos(d.todos, [t('vieja')])).pending.map((x) => x.id)).toEqual(['pan']);
    expect(serialize(parse(serialize(d)))).toBe(serialize(d));
  });
  it('pendientes: dos dispositivos se fusionan tarea a tarea, sin tocar hábitos ni días', () => {
    const now = Date.now();
    const a = { ...emptyData(), todos: [{ id: 'a', text: 'A', c: 1, u: now - 5 }, { id: 'x', text: 'X', c: 2, u: now - 5 }, { id: 'q', text: '', c: 3, del: true, u: now }] };
    const b = { ...emptyData(), todos: [{ id: 'b', text: 'B', c: 4, u: now }, { id: 'x', text: 'X', c: 2, done: now, u: now }, { id: 'q', text: 'Q', c: 3, u: now - 9 }] };
    for (const m of [mergeData(a, b), mergeData(b, a)]) {
      const s = splitTodos(m.todos);
      expect([s.pending.map((x) => x.id), s.done.map((x) => x.id)]).toEqual([['b', 'a'], ['x']]);
    }
    // Una versión antigua de la app que no conoce las tareas no las borra
    expect(mergeData(a, emptyData()).todos!.length).toBe(3);
    // Sin tareas, el archivo es igual que antes
    expect(serialize(emptyData())).not.toContain('todos');
  });
  it('teléfono nuevo: al conectar por primera vez manda el repositorio, sin perder lo marcado antes', () => {
    const now = Date.now();
    const repo = emptyData();
    repo.config = { ...repo.config, u: 100, habits: repo.config.habits.map((h) => (h.id === 'lec' ? { ...h, label: 'Leer en la cama' } : h)) };
    repo.days['2026-12-20'] = { h: { jupi: { o: 'si', p: 4 }, papa: { o: 'si', p: 5 } }, note: 'hola', u: 100 };
    repo.days['2026-12-21'] = { h: { jupi: { o: 'si', p: 4 } }, u: 100 };
    const nuevo = emptyData();
    nuevo.config = { ...nuevo.config, name: 'Otra', u: now - 9 };
    nuevo.days['2026-12-20'] = { h: { jupi: { o: 'no', p: 0 }, lec: { o: 'si', p: 3 } }, u: now - 9 };
    nuevo.days['2026-12-22'] = { h: { aer: { o: 'lt20', p: 2, v: 15 } }, u: now - 9 };
    const m = mergeFirst(nuevo, repo, now);
    expect(m.config).toEqual({ ...repo.config, u: now });
    expect(m.days['2026-12-20']).toEqual({ h: { jupi: { o: 'si', p: 4 }, papa: { o: 'si', p: 5 }, lec: { o: 'si', p: 3 } }, note: 'hola', u: now });
    expect(m.days['2026-12-21']).toEqual(repo.days['2026-12-21']);
    expect(m.days['2026-12-22']).toEqual(nuevo.days['2026-12-22']);
    // Otra ventana con lo de antes ya no lo deshace, y un teléfono sin tocar queda igual que el repositorio
    expect(mergeData(nuevo, m).config).toEqual(m.config);
    expect(serialize(mergeFirst(emptyData(), repo))).toBe(serialize(repo));
    // Si en el repositorio nunca se tocó la configuración, vale la del dispositivo
    expect(mergeFirst(nuevo, { ...repo, config: { ...repo.config, u: 0 } }).config.name).toBe('Otra');
  });
  it('guarda sus datos aparte de los de Julián', () => {
    expect(carol.storageKey).not.toBe(julian.storageKey);
    expect(carol.prefix).not.toBe(julian.prefix);
    expect(carol.channel).not.toBe(julian.channel);
    expect(carol.defaultRepo).toBe('habitos-carol-datos');
  });
});
