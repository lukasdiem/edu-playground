import { describe, expect, it } from 'vitest';
import { addTrain, createEngine, depart, isLocked, setHeld, span, step, type EngineEvent, type EngineState } from '../../src/logic/engine.ts';
import { sample } from '../../src/logic/geometry.ts';
import { CROSSING_LAYOUTS, LAYOUTS, layoutsWith } from '../../src/logic/layouts.ts';
import { crossingsOf, destination, nodes, orient, settingFor, stationsOf, switchesOf, type Layout } from '../../src/logic/network.ts';
import { createSession, holdTrain, routeTo, tick } from '../../src/logic/session.ts';
import { createSkill } from '../../src/logic/adaptive.ts';

const both = (l: Layout): Layout[] => [l, orient(l, 'portrait')];

describe('crossing networks', () => {
  it('the normal networks have no crossings, the crossing networks exactly one', () => {
    for (const l of LAYOUTS) expect(crossingsOf(l)).toHaveLength(0);
    for (const l of CROSSING_LAYOUTS) for (const o of both(l)) expect(crossingsOf(o), l.id).toHaveLength(1);
  });

  it('every station is still reached through exactly one setting', () => {
    for (const l of CROSSING_LAYOUTS) for (const o of both(l)) for (const st of stationsOf(o)) expect(destination(o, settingFor(o, st.id)).id).toBe(st.id);
  });

  it('keeps tracks 14 px apart except at the crossing and right after a switch', () => {
    for (const l of CROSSING_LAYOUTS) {
      const [c] = crossingsOf(l);
      const near = (x: number, y: number): boolean => !!c && Math.hypot(x - c.x, y - c.y) < 22;
      const pieces = nodes(l.root);
      for (const a of pieces) for (const b of pieces) {
        if (a === b) continue;
        const sa = sample(a.path, 2).slice(16);
        const sb = sample(b.path, 2).slice(16);
        for (const p of sa) for (const q of sb) if (!near(p.x, p.y) && !near(q.x, q.y)) expect(Math.hypot(p.x - q.x, p.y - q.y), `${l.id} ${a.id}/${b.id}`).toBeGreaterThanOrEqual(14);
      }
    }
  });

  it('are only offered when two trains may be out at once', () => {
    expect(layoutsWith(3)).toHaveLength(2);
    expect(layoutsWith(3, true).map((l) => l.id)).toContain('kreuzung');
    expect(layoutsWith(4, true).map((l) => l.id)).toContain('schere');
  });
});

/**
 * Train 1 leaves for `first`; train 2 waits at the signal and leaves `delay` seconds later for `second`
 * (its switches are set as soon as train 1 is past them).
 */
function race(layout: Layout, first: string, second: string, delay: number, holdFirst = false): { events: EngineEvent[]; e: EngineState } {
  const e = createEngine(layout, settingFor(layout, first));
  const t1 = addTrain(e, 1, null);
  depart(e, t1.id);
  const t2 = addTrain(e, 2, null);
  const events: EngineEvent[] = [];
  let switched = false;
  for (let time = 0; time < 40; time += 0.05) {
    if (!switched && t1.trail.length >= 2 && switchesOf(layout).every((sw) => !isLocked(e, sw))) {
      switched = true;
      Object.assign(e.switches, settingFor(layout, second));
    }
    if (t2.state === 'waiting' && time >= delay) depart(e, t2.id);
    if (holdFirst) {
      const c = e.crossings[0];
      const close = c && t1.state === 'running' && (span(t1, c.a) !== null || span(t1, c.b) !== null);
      setHeld(e, t1.id, Boolean(close) && t2.state === 'running');
    }
    events.push(...step(e, 0.05, 30));
  }
  return { events, e };
}

describe('two trains on a crossing', () => {
  const layout = CROSSING_LAYOUTS.find((l) => l.id === 'kreuzung') as Layout;

  it('bump into each other when they reach it together', () => {
    const crashes = [2.5, 3, 3.5].filter((d) => race(layout, 'c', 'b', d).events.some((ev) => ev.type === 'crash'));
    expect(crashes.length).toBeGreaterThan(0);
    const d = crashes[0] ?? 0;
    const { e } = race(layout, 'c', 'b', d);
    expect(e.trains.filter((t) => t.state === 'crashed')).toHaveLength(2);
  });

  it('get through when one train is held until the other has passed', () => {
    for (const d of [2.5, 3, 3.5]) {
      const { events } = race(layout, 'c', 'b', d, true);
      expect(events.some((ev) => ev.type === 'crash'), `delay ${d}`).toBe(false);
      expect(events.filter((ev) => ev.type === 'arrived').map((ev) => ev.type === 'arrived' && ev.stationId)).toEqual(['b', 'c']);
    }
  });

  it('a held train does not move, and only running trains can be held', () => {
    const e = createEngine(layout, settingFor(layout, 'a'));
    const t = addTrain(e, 1, null);
    expect(setHeld(e, t.id, true)).toBe(false);
    depart(e, t.id);
    step(e, 1, 30);
    expect(setHeld(e, t.id, true)).toBe(true);
    const d = t.d;
    step(e, 2, 30);
    expect(t.d).toBe(d);
    setHeld(e, t.id, false);
    step(e, 1, 30);
    expect(t.d).toBeGreaterThan(d);
  });
});

describe('a crash in a session', () => {
  it('only slows the track dial and sends the same cargo again', () => {
    const s = createSession({ topic: 'articulos', skill: createSkill(3, 3), calm: false, orientation: 'landscape', seed: 5, variant: 2 });
    expect(s.layout.id).toBe('kreuzung');
    let crash = null;
    for (let i = 0; i < 4000 && !crash; i++) {
      const evs = tick(s, 0.05);
      for (const ev of evs) if (ev.type === 'crash') crash = ev;
      // Send the first train to "c" and the next one to "b", so their routes cross.
      // Like a student: route each train before its first switch, once the one ahead is past it.
      for (const t of s.engine.trains) {
        const clear = s.engine.trains.every((o) => o === t || o.state !== 'running' || o.trail.length >= 2);
        const before = t.state === 'waiting' || (t.state === 'running' && t.trail.length === 1);
        if (before && clear) routeTo(s, t.id % 2 ? 'c' : 'b');
      }
    }
    expect(crash).not.toBeNull();
    if (!crash) return;
    expect(s.skill.lang).toBe(3);
    expect(s.skill.track).toBe(2);
    expect(crash.changes).toEqual(['slower']);
    expect(s.pending.slice(0, crash.cargo.length)).toEqual(crash.cargo);
    expect(s.tt.deliveries).toHaveLength(0);
    expect(holdTrain(s, crash.trains[0].id, true)).toBe(false);
  });
});
