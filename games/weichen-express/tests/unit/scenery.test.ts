import { describe, expect, it } from 'vitest';
import { REGIONS } from '../../src/logic/adaptive.ts';
import { rectsOverlap, sample } from '../../src/logic/geometry.ts';
import { LAYOUTS } from '../../src/logic/layouts.ts';
import { nodes, orient, switchesOf } from '../../src/logic/network.ts';
import { buildScenery, TRACK_CLEARANCE } from '../../src/logic/scenery.ts';

const cases = LAYOUTS.flatMap((l) => (['landscape', 'portrait'] as const).flatMap((o) => REGIONS.map((r) => [l.id, o, r, orient(l, o)] as const)));

describe.each(cases)('scenery %s (%s, %s)', (_id, _o, region, layout) => {
  const scenery = buildScenery(layout, region, 42);
  const track = nodes(layout.root).flatMap((n) => sample(n.path, 1));

  it('puts nothing on or next to a track', () => {
    for (const p of scenery.props) {
      for (const t of track) {
        const dx = Math.max(p.footprint.x0 - t.x, 0, t.x - p.footprint.x1);
        const dy = Math.max(p.footprint.y0 - t.y, 0, t.y - p.footprint.y1);
        expect(Math.hypot(dx, dy), `${p.kind} at ${p.x},${p.y}`).toBeGreaterThanOrEqual(TRACK_CLEARANCE - 1);
      }
    }
  });

  it('puts nothing on a station or on another object', () => {
    for (const p of scenery.props) for (const s of scenery.stations) expect(rectsOverlap(p.footprint, s.building) || rectsOverlap(p.footprint, s.platform)).toBe(false);
    for (let i = 0; i < scenery.props.length; i++) for (let j = i + 1; j < scenery.props.length; j++) {
      const a = scenery.props[i];
      const b = scenery.props[j];
      if (a && b) expect(rectsOverlap(a.footprint, b.footprint)).toBe(false);
    }
  });

  it('has a lever beside every switch, clear of the tracks', () => {
    expect(scenery.levers.map((l) => l.switchId).sort()).toEqual(switchesOf(layout).map((s) => s.id).sort());
    for (const l of scenery.levers) for (const t of track) expect(Math.hypot(t.x - l.x, t.y - (l.y - 3)), l.switchId).toBeGreaterThan(6);
  });

  it('is a lively landscape', () => {
    expect(scenery.props.length).toBeGreaterThanOrEqual(15);
    expect(new Set(scenery.props.map((p) => p.kind)).size).toBeGreaterThanOrEqual(3);
  });

  it('is the same for the same seed', () => {
    expect(buildScenery(layout, region, 42).props).toEqual(scenery.props);
  });
});
