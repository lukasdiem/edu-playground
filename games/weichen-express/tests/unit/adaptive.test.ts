import { describe, expect, it } from 'vitest';
import { createSkill, regionFor, stationsFor, trackSettings, update, type Outcome, type Skill } from '../../src/logic/adaptive.ts';

const right: Outcome = { correct: true, firstTry: true, quick: false, decided: true };
const quick: Outcome = { ...right, quick: true };
const wrong: Outcome = { correct: false, firstTry: false, quick: false, decided: true };
const tooFast: Outcome = { correct: false, firstTry: false, quick: false, decided: false };

function play(skill: Skill, outcomes: Outcome[]): { skill: Skill; changes: string[] } {
  let s = skill;
  const changes: string[] = [];
  for (const o of outcomes) {
    const r = update(s, o);
    s = r.skill;
    changes.push(...r.changes);
  }
  return { skill: s, changes };
}

describe('adaptive difficulty', () => {
  it('three right answers in a row: one level up', () => {
    const r = play(createSkill(1), [right, right, right]);
    expect(r.skill.lang).toBe(2);
    expect(r.changes).toEqual(['up']);
  });

  it('three quick right answers: two levels up (Express)', () => {
    const r = play(createSkill(1), [quick, quick, quick]);
    expect(r.skill.lang).toBe(3);
    expect(r.changes).toContain('express');
  });

  it('two mistakes among the last four: one level down', () => {
    const r = play(createSkill(3), [right, wrong, right, wrong]);
    expect(r.skill.lang).toBe(2);
    expect(r.changes).toEqual(['down']);
  });

  it('one mistake does not lower the level', () => {
    expect(play(createSkill(3), [right, wrong, right]).skill.lang).toBe(3);
  });

  it('a train that went wrong without any decision only slows the trains down', () => {
    const r = play(createSkill(3, 3), [tooFast, tooFast]);
    expect(r.skill.lang).toBe(3);
    expect(r.skill.track).toBe(1);
    expect(r.changes).toEqual(['slower', 'slower']);
  });

  it('four quick right answers in a row speed the trains up', () => {
    const r = play(createSkill(5, 1), [quick, quick, quick, quick]);
    expect(r.skill.track).toBe(2);
  });

  it('stays within its bounds', () => {
    expect(play(createSkill(5), [quick, quick, quick]).skill.lang).toBe(5);
    expect(play(createSkill(1), [wrong, wrong, wrong, wrong]).skill.lang).toBe(1);
  });

  it('maps levels to stations, regions and speeds', () => {
    expect([1, 2, 3, 4, 5].map(stationsFor)).toEqual([2, 3, 3, 4, 5]);
    expect([1, 3, 5].map(regionFor)).toEqual(['andalucia', 'castilla', 'galicia']);
    expect(trackSettings(1).speed).toBeLessThan(trackSettings(4).speed);
    expect(trackSettings(4).onLine).toBe(2);
  });
});
