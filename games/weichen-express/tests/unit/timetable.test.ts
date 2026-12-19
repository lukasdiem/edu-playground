import { describe, expect, it } from 'vitest';
import { topicById } from '../../src/logic/content/index.ts';
import { createRng } from '../../src/logic/rng.ts';
import { createTimetable, MAX_REPEATS, nextGroup, record, summarize, TIMETABLE_TRAINS } from '../../src/logic/timetable.ts';

describe('timetable', () => {
  it('hands out ten trains in groups, then ends', () => {
    const tt = createTimetable(topicById('presente'), 3);
    const rng = createRng(3);
    let trains = 0;
    for (let g = nextGroup(tt, 1, rng); g; g = nextGroup(tt, 1, rng)) {
      trains += g.tasks.length;
      for (const t of g.tasks) record(tt, t, g.labels, 'first');
    }
    expect(trains).toBe(TIMETABLE_TRAINS);
    expect(summarize(tt)).toEqual(expect.objectContaining({ total: TIMETABLE_TRAINS, firstTry: TIMETABLE_TRAINS }));
  });

  it('brings a missed form back once at the end, with the same signs', () => {
    const tt = createTimetable(topicById('articulos'), 2, 2);
    const rng = createRng(5);
    const g = nextGroup(tt, 1, rng);
    if (!g) throw new Error('group');
    const [first, second] = g.tasks;
    if (!first || !second) throw new Error('tasks');
    record(tt, first, g.labels, 'missed');
    record(tt, second, g.labels, 'first');
    const again = nextGroup(tt, 1, rng);
    expect(again?.tasks).toEqual([first]);
    expect(again?.labels).toEqual(g.labels);
    record(tt, first, g.labels, 'missed');
    expect(nextGroup(tt, 1, rng)).toBeNull();
    const s = summarize(tt);
    expect(s.practise.map((t) => t.key)).toEqual([first.key]);
    expect(s.solid.map((t) => t.key)).toEqual([second.key]);
  });

  it('adds at most a few repeats', () => {
    const tt = createTimetable(topicById('ser-estar-hay'), 3);
    const rng = createRng(9);
    for (let g = nextGroup(tt, 1, rng); g && tt.deliveries.length < TIMETABLE_TRAINS; g = nextGroup(tt, 1, rng)) for (const t of g.tasks) record(tt, t, g.labels, 'missed');
    expect(tt.repeats.length).toBeLessThanOrEqual(MAX_REPEATS);
  });

  it('caps the stations at what the topic can fill', () => {
    expect(createTimetable(topicById('articulos'), 5).stations).toBe(4);
  });
});
