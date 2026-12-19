import { describe, expect, it } from 'vitest';
import { length, sample } from '../../src/logic/geometry.ts';
import { LAYOUTS, layoutsWith, stationCount } from '../../src/logic/layouts.ts';
import { destination, endOf, nodes, orient, parentOf, settingFor, stationsOf, switchesOf, STATION_END, type Layout } from '../../src/logic/network.ts';

const both = (l: Layout): Layout[] => [l, orient(l, 'portrait')];

describe('layouts', () => {
  it('has two networks for every number of stations from 2 to 5', () => {
    for (const n of [2, 3, 4, 5]) expect(layoutsWith(n)).toHaveLength(2);
    expect(new Set(LAYOUTS.map((l) => l.id)).size).toBe(LAYOUTS.length);
  });

  describe.each(LAYOUTS.map((l) => [l.id, l] as const))('%s', (_id, layout) => {
    it('reaches every station through exactly one setting of the switches', () => {
      for (const s of stationsOf(layout)) expect(destination(layout, { ...settingFor(layout, s.id) }).id).toBe(s.id);
      expect(stationsOf(layout)).toHaveLength(stationCount(layout));
    });

    it('joins every piece of track to its switch', () => {
      for (const n of nodes(layout.root)) {
        const parent = parentOf(layout, n);
        if (!parent) continue;
        expect(n.path[0]).toEqual(endOf(parent));
      }
    });

    it('ends all stations on one line, at least 30 px apart', () => {
      const ends = stationsOf(layout).map((s) => endOf(s));
      for (const e of ends) expect(e[0]).toBe(STATION_END);
      for (let i = 1; i < ends.length; i++) expect((ends[i]?.[1] ?? 0) - (ends[i - 1]?.[1] ?? 0)).toBeGreaterThanOrEqual(30);
    });

    it('stays inside the world', () => {
      for (const n of nodes(layout.root)) for (const [x, y] of n.path) {
        expect(y).toBeGreaterThanOrEqual(16);
        expect(y).toBeLessThanOrEqual(layout.height - 16);
        expect(x).toBeLessThanOrEqual(layout.width);
      }
    });

    it('keeps separate tracks at least 14 px apart (except right after a shared switch)', () => {
      const pieces = nodes(layout.root);
      for (const a of pieces) {
        for (const b of pieces) {
          if (a === b) continue;
          const related = parentOf(layout, a) === parentOf(layout, b) || parentOf(layout, a) === b || parentOf(layout, b) === a;
          const sa = sample(a.path, 2).slice(related ? 16 : 0);
          const sb = sample(b.path, 2).slice(related ? 16 : 0);
          for (const p of sa) for (const q of sb) expect(Math.hypot(p.x - q.x, p.y - q.y), `${a.id}/${b.id}`).toBeGreaterThanOrEqual(14);
        }
      }
    });

    it('gives each switch enough straight track before it for the lever and the lock', () => {
      for (const sw of switchesOf(layout)) expect(length(sw.path)).toBeGreaterThanOrEqual(20);
    });

    it('turns for portrait screens without changing the network', () => {
      const p = orient(layout, 'portrait');
      expect(p.width).toBe(layout.height);
      expect(p.height).toBe(layout.width);
      expect(stationsOf(p).map((s) => s.id)).toEqual(stationsOf(layout).map((s) => s.id));
      for (const l of both(layout)) for (const s of stationsOf(l)) expect(destination(l, settingFor(l, s.id)).id).toBe(s.id);
    });
  });
});
