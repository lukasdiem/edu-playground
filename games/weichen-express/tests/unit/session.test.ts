import { describe, expect, it } from 'vitest';
import { createSkill } from '../../src/logic/adaptive.ts';
import { settingFor } from '../../src/logic/network.ts';
import { createSession, departNow, stationFor, tick, toggleSwitch, waitingTrain, type Session, type SessionEvent } from '../../src/logic/session.ts';

/** Plays until the session ends; `answer` decides which label each train is sent to. */
function play(s: Session, answer: (cue: string, right: string) => string): SessionEvent[] {
  const all: SessionEvent[] = [];
  for (let i = 0; i < 40_000 && !s.done; i++) {
    const events = tick(s, 0.05);
    all.push(...events);
    const t = waitingTrain(s);
    if (t && s.calm) {
      const cargo = s.cargo.get(t.id);
      if (!cargo) continue;
      const station = stationFor(s, answer(cargo.task.cue, cargo.task.answer));
      if (!station) throw new Error('label not on a station');
      for (const [id, v] of Object.entries(settingFor(s.layout, station))) if (s.engine.switches[id] !== v) toggleSwitch(s, id);
      departNow(s);
    }
  }
  return all;
}

describe('session', () => {
  it('a perfect calm round delivers ten trains on the first try and climbs levels', () => {
    const s = createSession({ topic: 'presente', skill: createSkill(1), calm: true, orientation: 'landscape', seed: 1, variant: 0 });
    const events = play(s, (_c, right) => right);
    const done = events.find((e) => e.type === 'done');
    expect(done).toEqual(expect.objectContaining({ summary: expect.objectContaining({ total: 10, firstTry: 10 }) }));
    expect(s.skill.lang).toBeGreaterThan(1);
    expect(events.filter((e) => e.type === 'arrived').every((e) => e.type === 'arrived' && e.correct)).toBe(true);
  });

  it('a wrong station gives a second try with the same signs, and a twice-missed form comes back', () => {
    const s = createSession({ topic: 'articulos', skill: createSkill(1), calm: true, orientation: 'portrait', seed: 4, variant: 1 });
    let wrongOnce = false;
    const events = play(s, (cue, right) => {
      if (!wrongOnce) {
        // Send the very first train to a wrong station, twice.
        const other = s.labels.find((l) => l !== right) ?? right;
        if (s.tt.deliveries.length === 0 && [...s.cargo.values()].some((c) => c.attempt === 2)) wrongOnce = true;
        return other;
      }
      void cue;
      return right;
    });
    const arrivals = events.filter((e): e is Extract<SessionEvent, { type: 'arrived' }> => e.type === 'arrived');
    expect(arrivals[0]?.correct).toBe(false);
    expect(arrivals[1]?.cargo.task.key).toBe(arrivals[0]?.cargo.task.key);
    expect(arrivals[1]?.cargo.attempt).toBe(2);
    const summary = events.find((e) => e.type === 'done');
    expect(summary?.type === 'done' && summary.summary.total).toBe(11);
    expect(summary?.type === 'done' && summary.summary.practise).toHaveLength(1);
  });

  it('in real time a train leaves by itself; a wrong arrival without any decision only slows the trains', () => {
    const s = createSession({ topic: 'ser-estar-hay', skill: createSkill(3, 2), calm: false, orientation: 'landscape', seed: 2, variant: 0 });
    let first: SessionEvent | undefined;
    for (let i = 0; i < 4000 && !first; i++) first = tick(s, 0.05).find((e) => e.type === 'arrived');
    if (first?.type !== 'arrived') throw new Error('no arrival');
    if (first.correct) expect(s.skill.track).toBe(2);
    else {
      expect(first.tooFast).toBe(true);
      expect(s.skill.lang).toBe(3);
      expect(s.skill.track).toBe(1);
    }
  });

  it('changes the signs only when no train is out', () => {
    const s = createSession({ topic: 'presente', skill: createSkill(2), calm: true, orientation: 'landscape', seed: 8, variant: 1 });
    const events: SessionEvent[] = [];
    for (let i = 0; i < 40_000 && !s.done; i++) {
      const before = new Set(s.engine.trains.map((t) => t.id));
      for (const e of tick(s, 0.05)) {
        if (e.type === 'labels') expect(s.engine.trains.filter((t) => before.has(t.id))).toHaveLength(0);
        events.push(e);
      }
      const t = waitingTrain(s);
      if (t) departNow(s);
    }
    expect(events.filter((e) => e.type === 'labels').length).toBeGreaterThanOrEqual(3);
  });
});
