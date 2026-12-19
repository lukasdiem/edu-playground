import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../src/logic/adaptive.ts';
import { canStand, createHerd, stepHerd, tapHerd, type Herd } from '../../src/logic/critters.ts';
import { LAYOUTS } from '../../src/logic/layouts.ts';
import { nodes, orient } from '../../src/logic/network.ts';
import { sample } from '../../src/logic/geometry.ts';
import { buildScenery } from '../../src/logic/scenery.ts';

const GROUND = new Set(['sheep', 'cow', 'hen', 'chick', 'egg', 'cat', 'rabbit']);

function minTrackDistance(h: Herd, layoutIndex: number, orientation: 'landscape' | 'portrait'): number {
  const layout = orient(LAYOUTS[layoutIndex]!, orientation);
  const pts = nodes(layout.root).flatMap((n) => sample(n.path, 2));
  let min = Infinity;
  for (const c of h.list) {
    if (!GROUND.has(c.kind)) continue;
    for (const p of pts) min = Math.min(min, Math.hypot(p.x - c.x, p.y - c.y));
  }
  return min;
}

describe('animals', () => {
  for (const region of REGIONS) {
    for (const orientation of ['landscape', 'portrait'] as const) {
      it(`${region}, ${orientation}: never walk onto a track in two minutes`, () => {
        LAYOUTS.forEach((base, i) => {
          const scenery = buildScenery(orient(base, orientation), region, 40 + i);
          const h = createHerd(scenery);
          expect(h.list.length, base.id).toBeGreaterThan(3);
          for (let k = 0; k < 1200; k++) stepHerd(h, 0.1);
          expect(minTrackDistance(h, i, orientation), base.id).toBeGreaterThan(5);
          for (const c of h.list) if (GROUND.has(c.kind) && c.state !== 'jump') expect(canStand(h, c.x, c.y) || (c.x === c.homeX && c.y === c.homeY)).toBe(true);
        });
      });
    }
  }

  it('a tapped hen lays an egg that hatches into a chick following her', () => {
    const scenery = buildScenery(orient(LAYOUTS[0]!, 'landscape'), 'galicia', 3);
    const h = createHerd(scenery);
    const hen = h.list.find((c) => c.kind === 'hen');
    if (!hen) throw new Error('no hen');
    expect(tapHerd(h, hen.x, hen.y - 3)?.kind).toBe('hen');
    const egg = h.list.find((c) => c.kind === 'egg');
    expect(egg?.follow).toBe(hen.id);
    for (let k = 0; k < 80; k++) stepHerd(h, 0.1);
    expect(h.list.find((c) => c.id === egg?.id)?.kind).toBe('chick');
  });

  it('three quick taps on a sheep make the whole flock jump', () => {
    const scenery = buildScenery(orient(LAYOUTS[0]!, 'landscape'), 'castilla', 9);
    const h = createHerd(scenery);
    const sheep = h.list.filter((c) => c.kind === 'sheep');
    expect(sheep.length).toBeGreaterThan(1);
    const s = sheep[0]!;
    for (let k = 0; k < 3; k++) {
      tapHerd(h, s.x, s.y - 3);
      stepHerd(h, 0.1, true);
    }
    expect(sheep.filter((o) => o.state === 'jump').length).toBe(sheep.length);
  });

  it('ducks stay on their pond, and a duck dives and comes up again', () => {
    const scenery = buildScenery(orient(LAYOUTS[1]!, 'landscape'), 'andalucia', 2);
    const h = createHerd(scenery);
    const duck = h.list.find((c) => c.kind === 'duck');
    if (!duck?.pond) return; // this scenery has no pond
    tapHerd(h, duck.x, duck.y - 3);
    expect(duck.state).toBe('hidden');
    for (let k = 0; k < 600; k++) {
      stepHerd(h, 0.1);
      const p = duck.pond;
      expect(((duck.x - p.x) / p.rx) ** 2 + ((duck.y - p.y) / p.ry) ** 2).toBeLessThanOrEqual(1);
    }
    expect(duck.state).not.toBe('hidden');
  });

  it('nobody moves with reduced motion, but eggs still hatch', () => {
    const scenery = buildScenery(orient(LAYOUTS[0]!, 'landscape'), 'andalucia', 5);
    const h = createHerd(scenery);
    const before = h.list.map((c) => [c.x, c.y]);
    const hen = h.list.find((c) => c.kind === 'hen');
    if (hen) tapHerd(h, hen.x, hen.y - 3);
    for (let k = 0; k < 100; k++) stepHerd(h, 0.1, true);
    h.list.slice(0, before.length).forEach((c, i) => expect([c.x, c.y]).toEqual(before[i]));
    if (hen) expect(h.list.some((c) => c.kind === 'chick')).toBe(true);
  });
});
