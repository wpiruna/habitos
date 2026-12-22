import { describe, it, expect } from 'vitest';
import { emptyData, dayScore, maxScore, maxPts, normalizeData, signed, goalLevel, todayKey, addDays } from '../core/model';
import { achievements, streaks, weeklyProgress } from '../core/stats';
import { mergeData, serialize, parse } from '../core/merge';
import { setProfile } from '../core/profile';
import { carol, moodFor, levelName, GROUPS } from './profile';
import { julian } from '../julian/profile';

setProfile(carol);

const best = () => Object.fromEntries(emptyData().config.habits.map((h) => {
  const o = [...h.options].sort((a, b) => b.pts - a.pts)[0];
  return [h.id, { o: o.id, p: o.pts }];
}));

describe('Hábitos Carol', () => {
  it('30 hábitos con los puntos de Carol', () => {
    const c = emptyData().config;
    expect(c.habits.length).toBe(30);
    const total = (g: string) => c.habits.filter((h) => h.group === g).reduce((s, h) => s + maxPts(h), 0);
    // Los totales de su lista (en Mente ella puso 8, pero con una sola cosa de TV al día el máximo es 6)
    expect(GROUPS.map((g) => [g.id, total(g.id)])).toEqual([
      ['levantarse', 5], ['cuerpo', 26], ['calma', 20], ['mente', 6], ['cuidado', 5], ['casa', 4], ['carino', 13], ['tareas', 19]]);
    const p = (id: string) => c.habits.find((h) => h.id === id)!.options.map((o) => o.pts);
    expect({ mad: p('mad'), aer: p('aer'), fue: p('fue'), vasos: p('vasos'), hid: p('hid'), movil: p('movil'), tv: p('tv'), aco: p('aco'), paz: p('paz'), hablar: p('hablar'), remedios: p('remedios') }).toEqual({
      mad: [4, 2, 0], aer: [0, 2, 6, 7], fue: [0, 2, 6, 7], vasos: [1, 2], hid: [3, 2, 1, 0], movil: [7, 5, 0, 0], tv: [3, 2, 0], aco: [10, 8, 6, 4, 0], paz: [1, -20], hablar: [1, -2], remedios: [0, 0] });
    expect(new Set(c.habits.map((h) => h.id)).size).toBe(30);
    expect(maxScore(c)).toBe(100);
    expect(dayScore({ h: best(), u: 1 }, c)).toBe(100);
  });
  it('los puntos negativos restan, sin bajar de 0', () => {
    const c = emptyData().config;
    const h = { ...best(), paz: { o: 'si', p: -20 } };
    expect(dayScore({ h, u: 1 }, c)).toBe(Math.round(((98 - 21) / 98) * 100));
    expect(dayScore({ h: { paz: { o: 'si', p: -20 } }, u: 1 }, c)).toBe(0);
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
    expect(d.config).toMatchObject({ cv: 3, name: 'Carol', threshold: 50, u: 7 });
    expect(d.config.habits.length).toBe(31);
    expect(d.config.weeklyGoals.length).toBe(26);
    expect(d.days[past]).toMatchObject({ s: 95, note: 'hola', u: 5 });
    expect(dayScore(d.days[past], d.config)).toBe(95);
    expect(d.days[past].h).toEqual({ fue: { o: '20-40', p: 6 }, jupi: { o: 'si', p: 4 }, agua: { o: 'gt2', p: 10 }, yoga: { o: 'si', p: 10 } });
    expect(d.days[today].s).toBeUndefined();
    // Volver a leerlo no cambia nada más
    expect(serialize(parse(serialize(d)))).toBe(serialize(d));
  });
  it('Jupi y Paquita se despiertan según la nota', () => {
    expect(moodFor(0, true)).toMatchObject({ jupiSleepy: true, paquitaSleepy: true });
    expect(moodFor(54, true)).toMatchObject({ jupiSleepy: false, paquitaSleepy: true });
    expect(moodFor(75, true)).toMatchObject({ jupiSleepy: false, paquitaSleepy: false });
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
  it('guarda sus datos aparte de los de Julián', () => {
    expect(carol.storageKey).not.toBe(julian.storageKey);
    expect(carol.prefix).not.toBe(julian.prefix);
    expect(carol.channel).not.toBe(julian.channel);
    expect(carol.defaultRepo).toBe('habitos-carol-datos');
  });
});
