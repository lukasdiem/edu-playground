import { describe, expect, it } from 'vitest';
import { createSkill } from '../../src/logic/adaptive.ts';
import { TOPICS, topicById } from '../../src/logic/content/index.ts';
import { poseAt } from '../../src/logic/geometry.ts';
import { LAYOUTS } from '../../src/logic/layouts.ts';
import { settingFor, switchesOf, type SwitchStates } from '../../src/logic/network.ts';
import { createRng } from '../../src/logic/rng.ts';
import { createSession, departNow, stationFor, tick, toggleSwitch, waitingTrain } from '../../src/logic/session.ts';

// Lukas: "Es sollen keine fixen Muster erkennbar sein." Neither the order of the answers nor the
// switch positions may let a student get trains right without reading them.

describe('no patterns in the order of the answers', () => {
  // Only the routing topics: in the shunting yard (satzbau) every sentence is a train of its own.
  for (const id of TOPICS.map((t) => t.id)) {
    it(`${id}: with two stations the same sign also comes twice in a row`, () => {
      const topic = topicById(id);
      const rng = createRng(11);
      let repeats = 0;
      let changes = 0;
      for (let i = 0; i < 300; i++) {
        const g = topic.group(1 + (i % 3), 2, rng, new Set());
        g.tasks.slice(1).forEach((t, j) => (t.answer === g.tasks[j]?.answer ? repeats++ : changes++));
      }
      expect(repeats).toBeGreaterThan(50);
      expect(changes).toBeGreaterThan(50);
    });

    it(`${id}: no cue twice in a group`, () => {
      const topic = topicById(id);
      const rng = createRng(5);
      for (let level = 1; level <= 5; level++) {
        for (let stations = 2; stations <= topic.maxStations; stations++) {
          for (let i = 0; i < 40; i++) {
            const cues = topic.group(level, stations, rng, new Set()).tasks.map((t) => t.cue);
            expect(new Set(cues).size).toBe(cues.length);
          }
        }
      }
    });
  }
});

describe('no patterns in the switches', () => {
  it('each new train finds the switches in a random position, so the same moves do not always work', () => {
    const s = createSession({ topic: 'articulos', skill: createSkill(1), calm: true, orientation: 'landscape', seed: 3, variant: 0 });
    const found: string[] = [];
    for (let i = 0; i < 40_000 && !s.done; i++) {
      tick(s, 0.05);
      const t = waitingTrain(s);
      const cargo = t ? s.cargo.get(t.id) : undefined;
      if (!t || !cargo) continue;
      const station = stationFor(s, cargo.task.answer);
      if (!station) throw new Error('no station');
      const target: SwitchStates = settingFor(s.layout, station);
      // Was the switch already right, or did it need a flip?
      found.push(Object.entries(target).map(([id, v]) => (s.engine.switches[id] === v ? 'ok' : 'flip')).join());
      for (const [id, v] of Object.entries(target)) if (s.engine.switches[id] !== v) toggleSwitch(s, id);
      departNow(s);
    }
    expect(found.length).toBeGreaterThanOrEqual(10);
    expect(found).toContain('ok');
    expect(found).toContain('flip');
  });

  it('the first switch sits in the right half of the line, for a long approach', () => {
    for (const layout of LAYOUTS) {
      const first = switchesOf(layout)[0];
      if (!first) throw new Error(layout.id);
      expect(poseAt(first.path, Number.MAX_SAFE_INTEGER).x, layout.id).toBeGreaterThanOrEqual(110);
    }
  });
});
