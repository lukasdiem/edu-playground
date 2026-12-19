import { describe, expect, it } from 'vitest';
import { addTrain, createEngine, depart, headingTo, isLocked, poseOf, step, toggle, TRAIN_LENGTH, type EngineEvent, type EngineState } from '../../src/logic/engine.ts';
import { LAYOUTS } from '../../src/logic/layouts.ts';
import { settingFor, switchesOf, type SwitchNode } from '../../src/logic/network.ts';

const gabelung = LAYOUTS.find((l) => l.id === 'gabelung');
if (!gabelung) throw new Error('layout');

function run(state: EngineState, seconds: number, speed = 30): EngineEvent[] {
  const events: EngineEvent[] = [];
  for (let t = 0; t < seconds; t += 0.05) events.push(...step(state, 0.05, speed));
  return events;
}

const sw = (id: string): SwitchNode => {
  const s = switchesOf(gabelung).find((x) => x.id === id);
  if (!s) throw new Error(id);
  return s;
};

describe('engine', () => {
  it('a train waits at the signal until it departs, then reaches the station the switches point to', () => {
    const e = createEngine(gabelung, settingFor(gabelung, 'b'));
    const t = addTrain(e, 0, null);
    expect(run(e, 30)).toEqual([]);
    expect(t.state).toBe('waiting');
    expect(depart(e, t.id)).toBe(true);
    const events = run(e, 30);
    expect(events).toEqual([expect.objectContaining({ type: 'arrived', stationId: 'b' })]);
  });

  it('leaves by itself after the waiting time', () => {
    const e = createEngine(gabelung);
    addTrain(e, 0, 2);
    const events = run(e, 2.2);
    expect(events.map((x) => x.type)).toEqual(['departed']);
  });

  it('follows a switch that is set while the train is on its way', () => {
    const e = createEngine(gabelung, settingFor(gabelung, 'c'));
    const t = addTrain(e, 0, 0);
    run(e, 1);
    expect(headingTo(e, t)).toBe('c');
    for (const [id, v] of Object.entries(settingFor(gabelung, 'a'))) if (e.switches[id] !== v) expect(toggle(e, id)).toBe('switched');
    expect(headingTo(e, t)).toBe('a');
    expect(run(e, 30).at(-1)).toEqual(expect.objectContaining({ stationId: 'a' }));
  });

  it('locks a switch while the train is on it and frees it once the last wagon has passed', () => {
    const e = createEngine(gabelung, settingFor(gabelung, 'c'));
    const t = addTrain(e, 0, 0);
    let wasLocked = false;
    let freedAfter = false;
    for (let i = 0; i < 400 && t.state !== 'arrived'; i++) {
      step(e, 0.05, 30);
      const locked = isLocked(e, sw('w1'));
      if (locked) wasLocked = true;
      if (wasLocked && !locked) freedAfter = true;
    }
    expect(wasLocked).toBe(true);
    expect(freedAfter).toBe(true);
    expect(t.state).toBe('arrived');
  });

  it('refuses to switch under a train', () => {
    const e = createEngine(gabelung, settingFor(gabelung, 'c'));
    const t = addTrain(e, 0, 0);
    while (!isLocked(e, sw('w1'))) step(e, 0.05, 30);
    expect(toggle(e, 'w1')).toBe('locked');
    expect(headingTo(e, t)).toBe('c');
  });

  it('remembers when a switch was set for the trains on the way', () => {
    const e = createEngine(gabelung);
    const t = addTrain(e, 0, null);
    run(e, 1.5);
    toggle(e, 'w2');
    expect(t.lastDecision).toBeCloseTo(1.5, 1);
  });

  it('keeps a second train behind the first one', () => {
    const e = createEngine(gabelung, settingFor(gabelung, 'c'));
    const a = addTrain(e, 0, 0);
    const b = addTrain(e, 1, 0);
    for (let i = 0; i < 300; i++) {
      step(e, 0.05, 40);
      if (b.state === 'running' && a.state !== 'arrived' && a.trail.length === b.trail.length) {
        const pa = poseOf(a);
        const pb = poseOf(b);
        expect(Math.hypot(pa.x - pb.x, pa.y - pb.y)).toBeGreaterThanOrEqual(TRAIN_LENGTH - 1);
      }
    }
  });
});
