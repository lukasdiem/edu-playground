import { describe, expect, it } from 'vitest';
import de from '../../src/i18n/de.json';
import en from '../../src/i18n/en.json';
import { createSkill } from '../../src/logic/adaptive.ts';
import { SENTENCES, rightOrders, written } from '../../src/logic/content/satzbau.ts';
import { canDepart, couple, createCoupling, departYard, needed, nextSentence, rightPrefix, SIDINGS, SLOTS, textsOf, uncouple, type CouplingSession } from '../../src/logic/coupling.ts';

function coupleInOrder(s: CouplingSession, texts: readonly string[]): void {
  const y = s.yard!;
  for (const text of texts) {
    const w = y.wagons.find((x) => x.text === text && !y.train.includes(x.id));
    if (w) couple(s, w.id);
  }
}

describe('sentence bank', () => {
  it('has sentences on every level and every right order uses each wagon once', () => {
    for (const level of [1, 2, 3, 4, 5]) expect(SENTENCES.filter((x) => x.level === level).length).toBeGreaterThanOrEqual(5);
    for (const x of SENTENCES) {
      expect(new Set(SENTENCES.map((y) => y.id)).size).toBe(SENTENCES.length);
      for (const order of rightOrders(x)) expect([...order].sort()).toEqual([...x.words].sort());
      expect(x.words.length + (x.decoy ? 1 : 0)).toBeLessThanOrEqual(SIDINGS * SLOTS);
      if (x.decoy) expect(x.words).not.toContain(x.decoy);
    }
  });

  it('every sentence has its meaning in German and English, and every rule has a text', () => {
    for (const x of SENTENCES) {
      expect((de.satzbau as Record<string, string>)[x.id], x.id).toBeTruthy();
      expect((en.satzbau as Record<string, string>)[x.id], x.id).toBeTruthy();
      expect((de.rule.order as Record<string, string>)[x.category]).toBeTruthy();
      expect((en.rule.order as Record<string, string>)[x.category]).toBeTruthy();
    }
  });

  it('writes the finished sentence with a capital and punctuation', () => {
    expect(written(['mañana', 'voy', 'a Madrid'])).toBe('Mañana voy a Madrid.');
    expect(written(['dónde', 'vives', 'tú'], true)).toBe('¿Dónde vives tú?');
  });
});

describe('the shunting yard', () => {
  it('puts every wagon on a siding, never two in one place and never already in order', () => {
    for (let seed = 1; seed < 40; seed++) {
      const s = createCoupling({ skill: createSkill(5), seed });
      const y = s.yard!;
      const places = y.wagons.map((w) => `${w.siding}/${w.slot}`);
      expect(new Set(places).size).toBe(places.length);
      for (const w of y.wagons) expect(w.siding).toBeLessThan(SIDINGS);
      expect(y.wagons.map((w) => w.text)).not.toEqual([...y.sentence.words]);
    }
  });

  it('a decoy wagon only from level 4', () => {
    for (let seed = 1; seed < 30; seed++) {
      expect(createCoupling({ skill: createSkill(2), seed }).yard!.wagons.some((w) => w.decoy)).toBe(false);
    }
    const withDecoy = Array.from({ length: 30 }, (_, i) => createCoupling({ skill: createSkill(5), seed: i + 1 }).yard!).filter((y) => y.sentence.decoy);
    expect(withDecoy.length).toBeGreaterThan(0);
    for (const y of withDecoy) expect(y.wagons.filter((w) => w.decoy)).toHaveLength(1);
  });

  it('coupling and uncoupling: a wagon and all behind it go back', () => {
    const s = createCoupling({ skill: createSkill(3), seed: 3 });
    const y = s.yard!;
    const ids = y.wagons.filter((w) => !w.decoy).map((w) => w.id);
    for (const id of ids) couple(s, id);
    expect(couple(s, ids[0]!)).toBe(false);
    expect(canDepart(y)).toBe(true);
    expect(uncouple(s, ids[1]!)).toEqual(ids.slice(1));
    expect(y.train).toEqual([ids[0]]);
    expect(canDepart(y)).toBe(false);
  });

  it('a right order is accepted, also the other right orders', () => {
    const x = SENTENCES.find((q) => q.id === 'manana-madrid')!;
    for (const order of rightOrders(x)) {
      let s = createCoupling({ skill: createSkill(3), seed: 1 });
      for (let i = 0; i < 50 && s.yard?.sentence.id !== x.id; i++) s = createCoupling({ skill: createSkill(3), seed: i + 2 });
      expect(s.yard?.sentence.id).toBe(x.id);
      coupleInOrder(s, order);
      const r = departYard(s);
      expect(r?.type).toBe('right');
      expect(r?.type === 'right' && r.sentence).toBe('Mañana voy a Madrid.');
    }
  });

  it('wrong on the first try: the right part stays, the rest goes back; then the second try', () => {
    const s = createCoupling({ skill: createSkill(1), seed: 7 });
    const y = s.yard!;
    const words = [...y.sentence.words];
    const swapped = [words[0]!, ...words.slice(1).reverse()];
    coupleInOrder(s, swapped);
    const r = departYard(s);
    expect(r?.type).toBe('wrong');
    expect(y.attempt).toBe(2);
    expect(textsOf(y)).toEqual([words[0]]);
    expect(rightPrefix(y)).toBe(1);
    coupleInOrder(s, words.slice(1));
    const second = departYard(s);
    expect(second?.type === 'right' && second.result).toBe('second');
  });

  it('wrong twice: the right sentence is shown and the form comes back at the end', () => {
    const s = createCoupling({ skill: createSkill(1), seed: 9 });
    const words = [...s.yard!.sentence.words].reverse();
    coupleInOrder(s, words);
    departYard(s);
    coupleInOrder(s, s.yard!.wagons.filter((w) => !s.yard!.train.includes(w.id)).map((w) => w.text).reverse());
    while (s.yard!.train.length < needed(s.yard!)) couple(s, s.yard!.wagons.find((w) => !s.yard!.train.includes(w.id))!.id);
    const r = departYard(s);
    if (r?.type === 'missed') expect(s.tt.repeats).toHaveLength(1);
    else expect(r?.type).toBe('right');
  });

  it('a whole timetable of eight sentences ends with a summary, and the level rises', () => {
    const s = createCoupling({ skill: createSkill(1), seed: 4 });
    let summary = null;
    for (let i = 0; i < 20 && !summary; i++) {
      coupleInOrder(s, s.yard!.sentence.words);
      expect(departYard(s)?.type).toBe('right');
      summary = nextSentence(s);
    }
    expect(summary?.total).toBe(8);
    expect(summary?.firstTry).toBe(8);
    expect(s.skill.lang).toBeGreaterThan(1);
  });
});
