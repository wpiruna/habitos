import { describe, it, expect } from 'vitest';
import { emptyData, dayScore, maxScore, maxPts, normalizeData, toggleOption } from '../core/model';
import { achievements, streaks } from '../core/stats';
import { mergeData, serialize, parse } from '../core/merge';
import { setProfile } from '../core/profile';
import { carol, moodFor, levelName } from './profile';
import { julian } from '../julian/profile';

setProfile(carol);

const best = () => Object.fromEntries(emptyData().config.habits.map((h) => {
  const o = [...h.options].sort((a, b) => b.pts - a.pts)[0];
  return [h.id, { o: o.id, p: o.pts }];
}));

describe('Hábitos Carol', () => {
  it('11 hábitos, el día se puntúa sobre 100, sin plus', () => {
    const c = emptyData().config;
    expect(c.habits.map((h) => h.id)).toEqual(['aer', 'fue', 'relax', 'lec', 'movil', 'aco', 'agua', 'hid', 'jupi', 'papas', 'papa']);
    expect(c.habits.filter((h) => h.group === 'carino').map((h) => h.label)).toEqual(['Paseo con Jupi', 'Hablar con papás', 'Mimar a Papá']);
    expect(c.habits.some((h) => h.bonus)).toBe(false);
    expect(c.habits.reduce((s, h) => s + maxPts(h), 0)).toBe(110);
    expect(maxScore(c)).toBe(100);
    expect(dayScore({ h: best(), u: 1 }, c)).toBe(100);
    const sinPapa = best(); sinPapa.papa = { o: 'no', p: 1 };
    expect(dayScore({ h: sinPapa, u: 1 }, c)).toBe(Math.round(101 / 110 * 100));
    expect(c.name).toBe('Carol');
  });
  it('móvil: cuanto menos, mejor; hablar con papás: sí 10, no 1', () => {
    const c = emptyData().config;
    const movil = c.habits.find((h) => h.id === 'movil')!;
    expect(movil.options.map((o) => [o.label, o.pts])).toEqual([['<1 h', 10], ['1–1,5 h', 6], ['1,5–2 h', 3], ['>2 h', 1]]);
    const papas = c.habits.find((h) => h.id === 'papas')!;
    expect(toggleOption(papas, undefined, papas.options[1])).toEqual({ o: 'no', p: 1 });
  });
  it('pone al día una configuración guardada antes: Jupi a «Cariño» y llega «Mimar a Papá»', () => {
    const def = emptyData().config;
    const jupi = { ...def.habits.find((h) => h.id === 'jupi')!, group: 'cuerpo', label: 'Paseo con Jupi 🐾' };
    const v1habits = def.habits.filter((h) => h.id !== 'papa' && h.id !== 'jupi');
    v1habits.splice(2, 0, jupi);
    const extra = { id: 'yoga', label: 'Yoga', group: 'calma', active: true, options: def.habits[1].options };
    const d = normalizeData({ v: 1, config: { ...def, cv: 1, habits: [...v1habits, extra] }, days: { '2026-12-20': { h: { jupi: { o: 'gt60', p: 10 } }, u: 5 } } });
    expect(d.config.cv).toBe(2);
    expect(d.config.habits.map((h) => h.id)).toEqual(['aer', 'fue', 'relax', 'lec', 'movil', 'aco', 'agua', 'hid', 'jupi', 'papas', 'papa', 'yoga']);
    expect(d.config.habits.find((h) => h.id === 'jupi')).toMatchObject({ group: 'carino', label: 'Paseo con Jupi 🐾' });
    expect(d.days['2026-12-20'].h.jupi).toEqual({ o: 'gt60', p: 10 });
    expect(normalizeData(JSON.parse(JSON.stringify(d))).config.habits.length).toBe(12);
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
    d.days['2026-12-20'] = { h: { jupi: { o: 'gt60', p: 10 } }, note: 'Parque con Jupi', u: 3 };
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
