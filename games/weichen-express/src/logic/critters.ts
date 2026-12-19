/**
 * The animals that live in the picture: they graze, peck, hop, swim and fly, never on a track, and they
 * react when they are tapped (the easter eggs). Pure and DOM-free; `render/critters.ts` draws them.
 *
 * - Andalucía: sheep, hens, a cat, storks on the church tower, butterflies, ducks and frogs at the pond.
 * - Castilla: sheep, rabbits, hens, butterflies.
 * - Galicia: cows, hens by the hórreo, butterflies, ducks and frogs at the pond.
 *
 * Tapping: a hen lays an egg that wobbles, cracks and hatches into a chick that follows her; a sheep
 * jumps (three quick taps and the whole flock jumps); a cow moos; the cat purrs; a rabbit dashes off;
 * a duck dives and pops up somewhere else (the third dive brings a duckling); a frog leaps into the
 * pond; a stork takes a lap of honour over the line.
 */
import type { Region } from './adaptive.ts';
import { createRng, pick, type Rng } from './rng.ts';
import type { Pond, Scenery } from './scenery.ts';

export type CritterKind = 'sheep' | 'cow' | 'hen' | 'chick' | 'egg' | 'cat' | 'rabbit' | 'duck' | 'duckling' | 'frog' | 'stork' | 'butterfly';
export type CritterState = 'idle' | 'walk' | 'peck' | 'jump' | 'hidden' | 'fly' | 'wobble';
export type Effect = 'heart' | 'note' | 'splash' | 'crack' | 'dust' | 'sparkle';

export interface Critter {
  id: number;
  kind: CritterKind;
  x: number;
  y: number;
  /** Height above the ground (jumps, flight). */
  z: number;
  homeX: number;
  homeY: number;
  tx: number;
  ty: number;
  state: CritterState;
  /** Seconds left in the current state. */
  t: number;
  /** Seconds since creation; drives walk cycles and wing beats. */
  age: number;
  face: 1 | -1;
  /** Another critter this one follows (chicks, ducklings). */
  follow: number | null;
  /** Pond this one lives on or at (ducks, frogs). */
  pond: Pond | null;
  /** Taps in a row (for the flock jump and the duckling). */
  taps: number;
  lastTap: number;
}

export interface Pop {
  effect: Effect;
  x: number;
  y: number;
  age: number;
}

export interface Herd {
  region: Region;
  list: Critter[];
  pops: Pop[];
  rng: Rng;
  clock: number;
  nextId: number;
  width: number;
  height: number;
  /** 1 = an animal may not stand here (track, building, tree …). */
  blocked: Uint8Array;
}

const SPEED: Partial<Record<CritterKind, number>> = { sheep: 4, cow: 3, hen: 9, chick: 12, cat: 6, rabbit: 22, duck: 5, duckling: 7, butterfly: 14 };
const MAX_EGGS = 6;
const POP_LIFE = 1.1;

function add(h: Herd, kind: CritterKind, x: number, y: number, extra: Partial<Critter> = {}): Critter {
  const c: Critter = { id: h.nextId++, kind, x, y, z: 0, homeX: x, homeY: y, tx: x, ty: y, state: 'idle', t: 1 + h.rng() * 3, age: h.rng() * 10, face: h.rng() < 0.5 ? 1 : -1, follow: null, pond: null, taps: 0, lastTap: -10, ...extra };
  h.list.push(c);
  return c;
}

/** Whether an animal can stand with its feet at (x, y). */
export function canStand(h: Herd, x: number, y: number): boolean {
  const i = Math.round(x);
  const j = Math.round(y);
  if (i < 3 || j < 6 || i >= h.width - 3 || j >= h.height - 2) return false;
  for (const [dx, dy] of [[0, 0], [-2, 0], [2, 0], [0, -3]] as const) if (h.blocked[(j + dy) * h.width + i + dx]) return false;
  return true;
}

function inPond(p: Pond, x: number, y: number, inset = 0.7): boolean {
  const dx = (x - p.x) / p.rx;
  const dy = (y - p.y) / p.ry;
  return dx * dx + dy * dy <= inset * inset;
}

function freeNear(h: Herd, x: number, y: number, radius: number): { x: number; y: number } | null {
  for (let k = 0; k < 40; k++) {
    const a = h.rng() * Math.PI * 2;
    const r = radius * Math.sqrt(h.rng());
    const p = { x: Math.round(x + Math.cos(a) * r), y: Math.round(y + Math.sin(a) * r * 0.7) };
    if (canStand(h, p.x, p.y)) return p;
  }
  return null;
}

export function createHerd(scenery: Scenery, seed = scenery.seed): Herd {
  const h: Herd = {
    region: scenery.region,
    list: [],
    pops: [],
    rng: createRng(seed ^ 0x5eed),
    clock: 0,
    nextId: 1,
    width: scenery.width,
    height: scenery.height,
    blocked: Uint8Array.from(scenery.mask),
  };
  // The grazing animals of the scenery come alive: free their spots so they can walk off them.
  const grazers = scenery.props.filter((p) => p.kind === 'sheep' || p.kind === 'cow');
  for (const p of grazers) {
    const f = p.footprint;
    for (let j = Math.max(0, f.y0); j <= Math.min(h.height - 1, f.y1); j++) for (let i = Math.max(0, f.x0); i <= Math.min(h.width - 1, f.x1); i++) h.blocked[j * h.width + i] = 0;
  }
  for (const p of grazers) add(h, p.kind === 'cow' ? 'cow' : 'sheep', p.x, p.y);
  if (h.region === 'castilla') {
    // Castilla's flock is out in the open land.
    for (let k = 0; k < 4; k++) {
      const s = freeNear(h, h.width * (0.15 + h.rng() * 0.5), h.height * (0.2 + h.rng() * 0.6), 30);
      if (s) add(h, 'sheep', s.x, s.y);
    }
  }

  // Hens near the village (houses, the hórreo).
  const village = scenery.props.filter((p) => p.kind === 'house' || p.kind === 'horreo' || p.kind === 'church' || p.kind === 'windmill' || p.kind === 'barraca');
  const anchor = village[0];
  if (anchor) {
    for (let k = 0; k < (h.region === 'galicia' ? 4 : 3); k++) {
      const s = freeNear(h, anchor.x + 6, anchor.y + 6, 26);
      if (s) add(h, 'hen', s.x, s.y);
    }
  }
  // Storks nest on the church tower in Andalucía.
  const church = scenery.props.find((p) => p.kind === 'church');
  if (church && h.region === 'andalucia') add(h, 'stork', church.x + 12, church.y - 28, { homeX: church.x + 12, homeY: church.y - 28 });
  // A cat by the first station.
  const st = scenery.stations[0];
  if (st && h.region !== 'galicia') {
    const s = freeNear(h, (st.platform.x0 + st.platform.x1) / 2, st.platform.y1 + 6, 16);
    if (s) add(h, 'cat', s.x, s.y);
  }
  // Rabbits on the Castilian plain.
  if (h.region === 'castilla') {
    for (let k = 0; k < 3; k++) {
      const s = freeNear(h, h.width * h.rng(), h.height * h.rng(), 60);
      if (s) add(h, 'rabbit', s.x, s.y);
    }
  }
  // Ducks on and frogs by every pond.
  for (const pond of scenery.ponds) {
    for (let k = 0; k < 2; k++) add(h, 'duck', pond.x + (k ? 5 : -5), pond.y, { pond });
    add(h, 'frog', pond.x + pond.rx - 2, pond.y + pond.ry - 1, { pond, homeX: pond.x + pond.rx - 2, homeY: pond.y + pond.ry - 1 });
  }
  // Butterflies everywhere.
  for (let k = 0; k < 3; k++) add(h, 'butterfly', h.width * h.rng(), h.height * h.rng(), { z: 6 });
  return h;
}

function pop(h: Herd, effect: Effect, x: number, y: number): void {
  h.pops.push({ effect, x, y, age: 0 });
}

function byId(h: Herd, id: number | null): Critter | undefined {
  return id === null ? undefined : h.list.find((c) => c.id === id);
}

/** Move towards the target; true when there. Stops (and gives up the target) when the way is blocked. */
function walk(h: Herd, c: Critter, dt: number, ground = true): boolean {
  const dx = c.tx - c.x;
  const dy = c.ty - c.y;
  const d = Math.hypot(dx, dy);
  const v = (SPEED[c.kind] ?? 5) * dt;
  if (d <= v) {
    c.x = c.tx;
    c.y = c.ty;
    return true;
  }
  const nx = c.x + (dx / d) * v;
  const ny = c.y + (dy / d) * v;
  if (Math.abs(dx) > 0.5) c.face = dx > 0 ? 1 : -1;
  if (ground && !canStand(h, nx, ny)) {
    c.tx = c.x;
    c.ty = c.y;
    return true;
  }
  c.x = nx;
  c.y = ny;
  return false;
}

function wander(h: Herd, c: Critter, radius: number): void {
  const s = freeNear(h, c.homeX, c.homeY, radius);
  if (s) {
    c.tx = s.x;
    c.ty = s.y;
    c.state = 'walk';
  } else c.t = 1;
}

function stepOne(h: Herd, c: Critter, dt: number, still: boolean): void {
  c.age += dt;
  c.t -= dt;
  switch (c.kind) {
    case 'sheep':
    case 'cow':
    case 'cat':
    case 'hen': {
      if (c.state === 'jump') {
        c.z = Math.max(0, Math.sin((1 - c.t / 0.5) * Math.PI) * (c.kind === 'cow' ? 2 : 5));
        if (c.t <= 0) {
          c.state = 'idle';
          c.z = 0;
          c.t = 1;
        }
        return;
      }
      if (still) return;
      if (c.state === 'walk') {
        if (walk(h, c, dt)) {
          c.state = c.kind === 'hen' ? 'peck' : 'idle';
          c.t = c.kind === 'hen' ? 0.6 + h.rng() : 2 + h.rng() * 5;
        }
      } else if (c.t <= 0) {
        if (c.kind === 'hen' && h.rng() < 0.5) {
          c.state = 'peck';
          c.t = 0.5 + h.rng();
        } else if (c.kind === 'cat' && h.rng() < 0.7) {
          c.state = 'idle';
          c.t = 3 + h.rng() * 4;
        } else wander(h, c, c.kind === 'hen' ? 18 : c.kind === 'cat' ? 10 : 22);
      }
      return;
    }
    case 'chick':
    case 'duckling': {
      if (still) return;
      const mother = byId(h, c.follow);
      if (!mother) return;
      // Trot behind the mother, a little to the side.
      const k = (c.id % 3) - 1;
      c.tx = mother.x - mother.face * (5 + Math.abs(k) * 3);
      c.ty = mother.y + k * 2;
      if (c.kind === 'duckling') {
        c.x += (c.tx - c.x) * Math.min(1, dt * 2);
        c.y += (c.ty - c.y) * Math.min(1, dt * 2);
        c.face = mother.face;
      } else if (Math.hypot(c.tx - c.x, c.ty - c.y) > 2) walk(h, c, dt);
      return;
    }
    case 'egg': {
      if (c.state === 'idle' && c.t <= 0) {
        c.state = 'wobble';
        c.t = 2.2;
      } else if (c.state === 'wobble' && c.t <= 0) {
        // Hatch: the egg becomes a chick that follows its hen.
        pop(h, 'crack', c.x, c.y - 3);
        c.kind = 'chick';
        c.state = 'idle';
        c.t = 1;
      }
      return;
    }
    case 'rabbit': {
      if (still) return;
      if (c.state === 'walk') {
        c.z = Math.abs(Math.sin(c.age * 12)) * 2;
        if (walk(h, c, dt)) {
          c.state = 'idle';
          c.z = 0;
          c.t = 1 + h.rng() * 4;
        }
      } else if (c.t <= 0) wander(h, c, 30);
      return;
    }
    case 'duck': {
      const p = c.pond;
      if (!p) return;
      if (c.state === 'hidden') {
        if (c.t <= 0) {
          // Pop up somewhere else on the pond.
          for (let k = 0; k < 20; k++) {
            const x = p.x + (h.rng() - 0.5) * p.rx * 1.4;
            const y = p.y + (h.rng() - 0.5) * p.ry * 1.4;
            if (inPond(p, x, y)) {
              c.x = x;
              c.y = y;
              break;
            }
          }
          c.state = 'idle';
          c.t = 2;
          pop(h, 'splash', c.x, c.y);
          if (c.taps >= 3) {
            c.taps = 0;
            if (h.list.filter((d) => d.kind === 'duckling' && d.follow === c.id).length < 3) add(h, 'duckling', c.x - 4, c.y, { follow: c.id, pond: p });
          }
        }
        return;
      }
      if (still) return;
      if (c.state === 'walk') {
        if (walk(h, c, dt, false)) {
          c.state = 'idle';
          c.t = 1 + h.rng() * 3;
        }
      } else if (c.t <= 0) {
        for (let k = 0; k < 10; k++) {
          const x = p.x + (h.rng() - 0.5) * p.rx * 1.4;
          const y = p.y + (h.rng() - 0.5) * p.ry * 1.4;
          if (inPond(p, x, y)) {
            c.tx = x;
            c.ty = y;
            c.state = 'walk';
            break;
          }
        }
      }
      return;
    }
    case 'frog': {
      const p = c.pond;
      if (!p) return;
      if (c.state === 'jump') {
        // A leap from the bank to the middle of the pond.
        const f = 1 - c.t / 0.7;
        c.x = c.homeX + (p.x - c.homeX) * f;
        c.y = c.homeY + (p.y - c.homeY) * f;
        c.z = Math.sin(f * Math.PI) * 7;
        if (c.t <= 0) {
          pop(h, 'splash', p.x, p.y);
          c.state = 'hidden';
          c.z = 0;
          c.t = 3;
        }
      } else if (c.state === 'hidden' && c.t <= 0) {
        c.x = c.homeX;
        c.y = c.homeY;
        c.state = 'idle';
      }
      return;
    }
    case 'stork': {
      if (c.state === 'fly') {
        // A lap of honour: a wide loop out over the line and back to the nest.
        const f = 1 - c.t / 7;
        const a = f * Math.PI * 2;
        const rx = Math.min(70, h.width / 3);
        c.x = c.homeX + Math.sin(a) * rx;
        c.y = c.homeY + 10 - Math.cos(a) * 10 + Math.sin(a * 2) * 6 + 10 * Math.sin(f * Math.PI);
        c.face = Math.cos(a) >= 0 ? 1 : -1;
        if (c.t <= 0) {
          c.state = 'idle';
          c.x = c.homeX;
          c.y = c.homeY;
          c.t = 30 + h.rng() * 30;
        }
      } else if (!still && c.t <= 0) {
        c.state = 'fly';
        c.t = 7;
      }
      return;
    }
    case 'butterfly': {
      if (still) return;
      if (Math.hypot(c.tx - c.x, c.ty - c.y) < 2 || c.t <= 0) {
        c.tx = Math.min(h.width - 4, Math.max(4, c.x + (h.rng() - 0.5) * 60));
        c.ty = Math.min(h.height - 4, Math.max(8, c.y + (h.rng() - 0.5) * 40));
        c.t = 4;
      }
      walk(h, c, dt, false);
      c.z = 6 + Math.sin(c.age * 5) * 2;
      return;
    }
  }
}

/** Advance all animals by `dt` seconds. With `still` (reduced motion) nobody walks or flies, but eggs still hatch. */
export function stepHerd(h: Herd, dt: number, still = false): void {
  h.clock += dt;
  for (const c of [...h.list]) stepOne(h, c, dt, still);
  for (const p of h.pops) p.age += dt;
  h.pops = h.pops.filter((p) => p.age < POP_LIFE);
}

/** The animal at a world point, if any (generous, so small animals are easy to hit with a finger). */
export function critterAt(h: Herd, x: number, y: number, reach = 7): Critter | null {
  let best: Critter | null = null;
  let bestD = reach;
  for (const c of h.list) {
    if (c.state === 'hidden') continue;
    const d = Math.hypot(c.x - x, c.y - c.z - 3 - y);
    if (d < bestD) {
      best = c;
      bestD = d;
    }
  }
  return best;
}

/** Tap on the picture at a world point. Returns the animal that reacted, or null. */
export function tapHerd(h: Herd, x: number, y: number): Critter | null {
  const c = critterAt(h, x, y);
  if (!c) return null;
  const quick = h.clock - c.lastTap < 1.5;
  c.taps = quick ? c.taps + 1 : 1;
  c.lastTap = h.clock;
  switch (c.kind) {
    case 'hen': {
      const eggs = h.list.filter((e) => e.kind === 'egg').length;
      if (eggs < MAX_EGGS && h.list.filter((e) => (e.kind === 'egg' || e.kind === 'chick') && e.follow === c.id).length < 4) {
        add(h, 'egg', c.x, c.y, { follow: c.id, t: 3 });
        // The hen steps aside proudly.
        c.state = 'jump';
        c.t = 0.5;
        pop(h, 'sparkle', c.x, c.y - 8);
      } else pop(h, 'note', c.x, c.y - 8);
      break;
    }
    case 'sheep': {
      c.state = 'jump';
      c.t = 0.5;
      pop(h, 'heart', c.x, c.y - 8);
      if (c.taps >= 3) {
        // Three quick taps: the whole flock jumps.
        for (const o of h.list) if (o.kind === 'sheep' && o !== c) {
          o.state = 'jump';
          o.t = 0.5 + h.rng() * 0.3;
        }
        c.taps = 0;
      }
      break;
    }
    case 'cow':
      c.state = 'jump';
      c.t = 0.5;
      pop(h, 'note', c.x + c.face * 4, c.y - 10);
      break;
    case 'cat':
      c.state = 'jump';
      c.t = 0.5;
      pop(h, 'heart', c.x, c.y - 9);
      break;
    case 'chick':
    case 'duckling':
      pop(h, 'heart', c.x, c.y - 5);
      break;
    case 'egg':
      if (c.state === 'idle') c.t = 0;
      break;
    case 'rabbit': {
      pop(h, 'dust', c.x, c.y);
      const s = freeNear(h, c.homeX, c.homeY, 60);
      if (s) {
        c.tx = s.x;
        c.ty = s.y;
        c.homeX = s.x;
        c.homeY = s.y;
        c.state = 'walk';
      }
      break;
    }
    case 'duck':
      pop(h, 'splash', c.x, c.y);
      c.state = 'hidden';
      c.t = 1.4;
      break;
    case 'frog':
      if (c.state === 'idle') {
        c.state = 'jump';
        c.t = 0.7;
      }
      break;
    case 'stork':
      if (c.state !== 'fly') {
        c.state = 'fly';
        c.t = 7;
      }
      break;
    case 'butterfly':
      pop(h, 'sparkle', c.x, c.y - c.z);
      c.tx = Math.min(h.width - 4, Math.max(4, c.x + pick(h.rng, [-40, 40])));
      c.ty = Math.max(8, c.y - 20);
      break;
  }
  return c;
}
