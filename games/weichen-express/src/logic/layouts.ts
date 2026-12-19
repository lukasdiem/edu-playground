/**
 * Hand-made track networks, two per number of stations. They are drawn for a landscape world
 * (320 × 180, trains enter on the left); `orient()` turns them for portrait screens.
 *
 * Design rules (checked in tests/unit/layouts.test.ts): every station has exactly one route, stations
 * end on the same line and are at least 30 px apart, tracks never come closer than 14 px except where
 * they leave a switch, and there is room for a switch lever next to every switch.
 */
import { route, type Pt } from './geometry.ts';
import { junction, station, STATION_END, WORLD_LONG, WORLD_SHORT, type Layout, type TrackNode } from './network.ts';

const E = STATION_END;
const IN = -12;

function landscape(id: string, root: TrackNode): Layout {
  return { id, width: WORLD_LONG, height: WORLD_SHORT, orientation: 'landscape', root };
}

/**
 * Track points are drawn on a 0–262 grid and then pushed towards the stations, so the switches sit in
 * the right part of the picture and the student has a long approach to read the cargo and think.
 */
const PULL = 0.68;
const p = (x: number, y: number): Pt => [x === IN || x === E ? x : Math.round(E - (E - x) * PULL), y];

export const LAYOUTS: readonly Layout[] = [
  // ---- 2 stations ----
  // A single Y in the middle of the valley.
  landscape(
    'erste-weiche',
    junction('w1', route(p(IN, 90), p(104, 90)), station('a', route(p(104, 90), p(168, 52), p(E, 52))), station('b', route(p(104, 90), p(168, 128), p(E, 128)))),
  ),
  // High line along the hill; the lower branch swings round the pond.
  landscape(
    'am-teich',
    junction('w1', route(p(IN, 58), p(122, 58)), station('a', route(p(122, 58), p(E, 58))), station('b', route(p(122, 58), p(196, 132), p(E, 132)))),
  ),
  // ---- 3 stations ----
  // Comes in low, climbs twice (the sketch Lukas liked).
  landscape(
    'gabelung',
    junction(
      'w1',
      route(p(IN, 132), p(78, 132)),
      junction('w2', route(p(78, 132), p(130, 92), p(150, 92)), station('a', route(p(150, 92), p(198, 52), p(E, 52))), station('b', route(p(150, 92), p(E, 92)))),
      station('c', route(p(78, 132), p(E, 132))),
    ),
  ),
  // Splits early: one line over the hill, the other forks again in the valley.
  landscape(
    'huegelbogen',
    junction(
      'w1',
      route(p(IN, 92), p(66, 92)),
      station('a', route(p(66, 92), p(128, 40), p(E, 40))),
      junction('w2', route(p(66, 92), p(122, 126), p(160, 126)), station('b', route(p(160, 126), p(206, 98), p(E, 98))), station('c', route(p(160, 126), p(206, 150), p(E, 150)))),
    ),
  ),
  // ---- 4 stations ----
  // Two forks on two levels, like a tree.
  landscape(
    'doppelgabel',
    junction(
      'w1',
      route(p(IN, 89), p(58, 89)),
      junction('w2', route(p(58, 89), p(108, 51), p(150, 51)), station('a', route(p(150, 51), p(198, 30), p(E, 30))), station('b', route(p(150, 51), p(198, 70), p(E, 70)))),
      junction('w3', route(p(58, 89), p(108, 127), p(168, 127)), station('c', route(p(168, 127), p(214, 108), p(E, 108))), station('d', route(p(168, 127), p(214, 148), p(E, 148)))),
    ),
  ),
  // A staircase: every switch sends the line one level up the slope.
  landscape(
    'kaskade',
    junction(
      'w1',
      route(p(IN, 148), p(46, 148)),
      junction(
        'w2',
        route(p(46, 148), p(92, 110), p(112, 110)),
        junction('w3', route(p(112, 110), p(158, 71), p(178, 71)), station('a', route(p(178, 71), p(222, 32), p(E, 32))), station('b', route(p(178, 71), p(E, 71)))),
        station('c', route(p(112, 110), p(E, 110))),
      ),
      station('d', route(p(46, 148), p(E, 148))),
    ),
  ),
  // ---- 5 stations ----
  // The big station: three levels, the lowest forks once more.
  landscape(
    'grosser-bahnhof',
    junction(
      'w1',
      route(p(IN, 90), p(46, 90)),
      junction('w2', route(p(46, 90), p(92, 58), p(118, 58)), station('a', route(p(118, 58), p(164, 26), p(E, 26))), station('b', route(p(118, 58), p(E, 58)))),
      junction(
        'w3',
        route(p(46, 90), p(128, 90)),
        station('c', route(p(128, 90), p(E, 90))),
        junction('w4', route(p(128, 90), p(172, 122), p(188, 122)), station('d', route(p(188, 122), p(E, 122))), station('e', route(p(188, 122), p(230, 154), p(E, 154)))),
      ),
    ),
  ),
  // Down the mountain: comes in at the top and every switch drops a level.
  landscape(
    'bergstrecke',
    junction(
      'w1',
      route(p(IN, 26), p(44, 26)),
      station('a', route(p(44, 26), p(E, 26))),
      junction(
        'w2',
        route(p(44, 26), p(88, 58), p(104, 58)),
        station('b', route(p(104, 58), p(E, 58))),
        junction(
          'w3',
          route(p(104, 58), p(148, 90), p(164, 90)),
          station('c', route(p(164, 90), p(E, 90))),
          junction('w4', route(p(164, 90), p(204, 122), p(212, 122)), station('d', route(p(212, 122), p(E, 122))), station('e', route(p(212, 122), p(248, 154), p(E, 154)))),
        ),
      ),
    ),
  ),
];

/**
 * Networks where two lines cross on the level (a diamond crossing). Only used when two trains may be
 * on the line at once (track dial 3+, not in calm mode): then one of them has to be stopped until the
 * other is through, or they bump into each other on the crossing.
 */
export const CROSSING_LAYOUTS: readonly Layout[] = [
  // The branch to the lowest station comes down the hill and crosses the straight line to the middle one.
  landscape(
    'kreuzung',
    junction(
      'w1',
      route(p(IN, 89), p(50, 89)),
      junction('w2', route(p(50, 89), p(100, 44), p(118, 44)), station('a', route(p(118, 44), p(E, 44))), station('c', route(p(118, 44), p(206, 134), p(E, 134)))),
      station('b', route(p(50, 89), p(E, 89))),
    ),
  ),
  // Two forks whose inner branches swap sides in an X in the middle of the valley.
  landscape(
    'schere',
    junction(
      'w1',
      route(p(IN, 89), p(46, 89)),
      junction('w2', route(p(46, 89), p(96, 40), p(128, 40)), station('a', route(p(128, 40), p(162, 24), p(E, 24))), station('c', route(p(128, 40), p(214, 112), p(E, 112)))),
      junction('w3', route(p(46, 89), p(76, 110), p(108, 110)), station('d', route(p(108, 110), p(156, 152), p(E, 152))), station('b', route(p(108, 110), p(140, 110), p(196, 64), p(E, 64)))),
    ),
  ),
];

export function stationCount(layout: Layout): number {
  const count = (n: TrackNode): number => (n.kind === 'station' ? 1 : count(n.branches[0]) + count(n.branches[1]));
  return count(layout.root);
}

export function layoutsWith(stations: number, crossings = false): Layout[] {
  return [...LAYOUTS, ...(crossings ? CROSSING_LAYOUTS : [])].filter((l) => stationCount(l) === stations);
}
