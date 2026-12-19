/**
 * The moving part of the picture, drawn every frame on a transparent canvas above the world:
 * the lit route, switch blades and levers, the signal, the trains and their smoke.
 */
import type { Region } from '../logic/adaptive.ts';
import { locate, poseOf, TRAIN_LENGTH, type EngineState, type Train } from '../logic/engine.ts';
import { poseAt, sample, type Pose } from '../logic/geometry.ts';
import { branchSide, routeFrom, switchesOf, type Layout, type TrackNode } from '../logic/network.ts';
import type { Scenery } from '../logic/scenery.ts';
import { AZULEJO } from './palette.ts';
import { Pix } from './pixels.ts';

export interface Sprite {
  canvas: HTMLCanvasElement;
  /** Pixel of the sprite that sits on the track centre line. */
  ax: number;
  ay: number;
}

/** Car centres behind the head, and which sprite they use. */
const CARS: { back: number; kind: 'loco' | 'tender' | 'wagon' }[] = [
  { back: 14, kind: 'loco' },
  { back: 35, kind: 'tender' },
  { back: 51, kind: 'wagon' },
];

interface Puff {
  x: number;
  y: number;
  age: number;
}

export interface TrainView {
  draw(engine: EngineState, opts: { highlight: Train | null; reducedMotion: boolean; dt: number; locked: Set<string> }): void;
}

export function createTrainView(canvas: HTMLCanvasElement, layout: Layout, scenery: Scenery): TrainView {
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('2d context');
  ctx.imageSmoothingEnabled = false;
  const px = new Pix(ctx);
  const vertical = layout.orientation === 'portrait';
  const sprites = buildSprites(scenery.region, vertical);
  const samples = new Map<TrackNode, Pose[]>();
  const samplesOf = (n: TrackNode): Pose[] => {
    let s = samples.get(n);
    if (!s) {
      s = sample(n.path, 1);
      samples.set(n, s);
    }
    return s;
  };
  const puffs: Puff[] = [];
  let puffClock = 0;
  let clock = 0;
  let still = false;
  /** When each crashed train bumped (view clock), for the rumble and the tumbling crates. */
  const crashedAt = new Map<number, number>();

  function routeGlow(engine: EngineState, train: Train | null): void {
    const head = train ? (train.trail[train.trail.length - 1] as TrackNode) : layout.root;
    const from = train ? Math.floor(train.d) : 0;
    const route = routeFrom(head, engine.switches);
    ctx!.globalAlpha = 0.45;
    route.forEach((n, i) => {
      for (const q of samplesOf(n).slice(i === 0 ? from : 0)) px.p('#ffe08a', q.x - 1, q.y - 1, 3, 3);
    });
    ctx!.globalAlpha = 1;
  }

  function switches(engine: EngineState, locked: Set<string>): void {
    for (const sw of switchesOf(layout)) {
      const state = engine.switches[sw.id] ?? 0;
      for (const idx of [0, 1] as const) {
        const on = idx === state;
        for (const q of samplesOf(sw.branches[idx]).slice(1, 14)) {
          const nx = -Math.sin(q.angle);
          const ny = Math.cos(q.angle);
          for (const o of [-2.5, 2.5]) px.p(on ? '#f5f7fa' : '#3a3d42', q.x + nx * o, q.y + ny * o);
        }
      }
      const lever = scenery.levers.find((l) => l.switchId === sw.id);
      if (lever) drawLever(px, lever.x, lever.y, branchSide(layout, sw, state), vertical, locked.has(sw.id));
    }
  }

  function signal(engine: EngineState): void {
    const waiting = engine.trains.some((t) => t.state === 'waiting');
    const { x, y } = scenery.signal;
    px.shadow(x + 1, y, 2, 1);
    px.p('#3b3b3b', x, y - 8, 1, 8);
    px.p('#2b2b2b', x - 1, y - 11, 3, 4);
    px.p(waiting ? '#ef4444' : '#22c55e', x, y - 10, 1, 2);
  }

  function drawTrain(t: Train): void {
    const crashed = t.state === 'crashed';
    if (crashed && !crashedAt.has(t.id)) crashedAt.set(t.id, clock);
    const since = clock - (crashedAt.get(t.id) ?? clock);
    CARS.forEach((car, k) => {
      const at = locate(t, car.back);
      // Cars still inside the tunnel are not drawn.
      if (at.node === layout.root && at.d < 4) return;
      const pose = poseAt(at.node.path, at.d);
      const sprite = sprites[car.kind];
      const residual = vertical ? pose.angle - Math.PI / 2 : pose.angle;
      // After a bump the cars rumble for a moment and end up slightly askew.
      const shake = crashed && !still && since < 1.2 ? Math.round(Math.sin(clock * 50 + k * 2)) : 0;
      const tilt = crashed ? (k % 2 === 0 ? 1 : -1) * (Math.PI / 16) : 0;
      ctx!.save();
      ctx!.translate(Math.round(pose.x) + shake, Math.round(pose.y));
      ctx!.rotate(Math.round(residual / (Math.PI / 16)) * (Math.PI / 16) + tilt);
      ctx!.drawImage(sprite.canvas, -sprite.ax, -sprite.ay);
      ctx!.restore();
    });
    if (crashed) tumble(t, since);
  }

  /** The cargo crates fly off the wagon and land next to the track, and a few stars circle the engine. */
  function tumble(t: Train, since: number): void {
    const wagon = poseOf(t, 51);
    const head = poseOf(t, 10);
    const p = still ? 1 : Math.min(1, since / 0.6);
    [[-9, -4], [7, -6], [2, 8]].forEach(([dx = 0, dy = 0], i) => {
      const x = wagon.x + dx * p;
      const y = wagon.y + dy * p - Math.sin(p * Math.PI) * 10;
      px.p('#7a4f28', x - 2, y - 2, 4, 4);
      px.p('#9a6a3a', x - 2, y - 2, 4, 1);
      px.p(i === 1 ? '#f0841a' : '#e2475a', x - 1, y - 1, 2, 2);
    });
    for (let k = 0; k < 3; k++) {
      const a = (still ? 0 : clock * 4) + (k * Math.PI * 2) / 3;
      px.p('#ffe08a', head.x + Math.cos(a) * 6, head.y - 12 + Math.sin(a) * 2, 2, 2);
    }
  }

  return {
    draw(engine, opts) {
      clock += opts.dt;
      still = opts.reducedMotion;
      for (const id of crashedAt.keys()) if (!engine.trains.some((t) => t.id === id)) crashedAt.delete(id);
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      routeGlow(engine, opts.highlight);
      switches(engine, opts.locked);
      signal(engine);
      // Back to front: trains lower on the screen are in front.
      const trains = [...engine.trains].sort((a, b) => poseOf(a).y - poseOf(b).y);
      for (const t of trains) drawTrain(t);
      if (!opts.reducedMotion) {
        puffClock += opts.dt;
        if (puffClock > 0.16) {
          puffClock = 0;
          for (const t of engine.trains) {
            if (t.state !== 'running') continue;
            const c = poseOf(t, 6);
            puffs.push({ x: c.x + (vertical ? 0 : 0), y: c.y - (vertical ? 4 : 12), age: 0 });
          }
        }
        for (const p of puffs) {
          p.age += opts.dt;
          p.y -= opts.dt * 9;
          p.x -= opts.dt * 4;
        }
        while (puffs.length > 0 && (puffs[0]?.age ?? 0) > 1.4) puffs.shift();
        for (const p of puffs) px.disc(p.x, p.y, 1.5 + p.age * 2.5, '#ffffff', Math.max(0, 0.75 - p.age * 0.5));
      }
    },
  };
}

/** Lever stand with a little azulejo sign that points where the switch sends the train. */
function drawLever(px: Pix, x: number, y: number, side: 'minus' | 'straight' | 'plus', vertical: boolean, locked: boolean): void {
  px.shadow(x + 1, y + 1, 4, 1);
  px.p('#4a2f17', x - 3, y - 1, 7, 3);
  px.p('#6b4423', x - 3, y - 1, 7, 1);
  px.p('#3b3b3b', x, y - 5, 1, 5);
  // Plate
  px.p(locked ? '#b91c1c' : AZULEJO.blue, x - 4, y - 12, 9, 8);
  px.p(AZULEJO.white, x - 3, y - 11, 7, 6);
  const arrow = ARROWS[vertical ? `v-${side}` : `h-${side}`] ?? [];
  arrow.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') px.p(locked ? '#b91c1c' : AZULEJO.blue, x - 3 + i + 1, y - 11 + j + 0, 1, 1);
  });
}

const ARROWS: Record<string, string[]> = {
  'h-straight': ['.....', '...#.', '#####', '...#.', '.....', '.....'],
  'h-minus': ['.###.', '...#.', '..#.#', '.#...', '#....', '.....'],
  'h-plus': ['#....', '.#...', '..#.#', '...#.', '.###.', '.....'],
  'v-straight': ['..#..', '..#..', '..#..', '#####', '.###.', '..#..'],
  'v-minus': ['....#', '...#.', '#.#..', '##...', '###..', '.....'],
  'v-plus': ['#....', '.#...', '..#.#', '...##', '..###', '.....'],
};

// ---------- Sprites ----------

function canvasOf(w: number, h: number, draw: (px: Pix) => void): HTMLCanvasElement {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  if (ctx) {
    ctx.imageSmoothingEnabled = false;
    draw(new Pix(ctx));
  }
  return c;
}

function wheel(px: Pix, cx: number, cy: number, r: number, col: string): void {
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j);
    if (d <= r + 0.3) px.p(d > r - 0.8 ? '#1b1b1b' : i === 0 || j === 0 ? '#7a1a14' : col, cx + i, cy + j);
  }
  px.p('#d8b04a', cx, cy);
}

function cargo(px: Pix, region: Region, x: number, y: number, w: number): void {
  for (let i = 0; i < Math.floor(w / 3); i++) {
    if (region === 'andalucia') {
      px.p('#f0841a', x + i * 3, y, 2, 2);
      px.p('#ffc46b', x + i * 3, y);
    } else if (region === 'valencia') {
      // Sacks of rice.
      px.p('#efe6d0', x + i * 3, y - 1, 3, 3);
      px.p('#cfc3a6', x + i * 3, y + 1, 3, 1);
    } else if (region === 'pirineos') {
      // Milk churns.
      px.p('#b8c0c6', x + i * 3, y - 1, 2, 3);
      px.p('#e4e9ec', x + i * 3, y - 1);
    } else if (region === 'castilla') {
      px.p('#e3c25e', x + i * 3, y - 1, 3, 3);
      px.p('#b8923a', x + i * 3 + 1, y, 1, 2);
    } else {
      px.p('#6e4a2a', x + i * 3, y, 3, 2);
      px.p('#9a6a3a', x + i * 3, y, 3, 1);
    }
  }
}

export function buildSprites(region: Region, vertical: boolean): Record<'loco' | 'tender' | 'wagon', Sprite> {
  if (!vertical) {
    return {
      loco: {
        ax: 15,
        ay: 14,
        canvas: canvasOf(34, 22, (px) => {
          const a = 1;
          const b = 14;
          px.shadow(a + 14, b + 5, 15, 2);
          px.p('#151515', a + 1, b, 27, 2);
          ['#7fb6e6', '#4f8fcb', '#2f6aa1', '#2f6aa1', '#1f4e79', '#1f4e79', '#163a5a'].forEach((col, k) => px.p(col, a + 9, b - 7 + k, 16, 1));
          for (const i of [13, 18, 23]) {
            px.p('#d4a017', a + i, b - 7, 1, 7);
            px.p('#ffe08a', a + i, b - 7);
          }
          px.p('#2b2b2b', a + 25, b - 7, 3, 7);
          px.p('#444444', a + 25, b - 7, 3, 1);
          px.p('#ffe8a8', a + 27, b - 9, 2, 2);
          px.p('#1b1b1b', a + 22, b - 11, 3, 4);
          px.p('#555555', a + 21, b - 12, 5, 1);
          px.p('#b8860b', a + 16, b - 9, 3, 2);
          px.p('#ffd75e', a + 16, b - 9, 2, 1);
          px.p('#8f281f', a + 1, b - 12, 9, 12);
          px.p('#c94a3a', a + 1, b - 12, 9, 1);
          px.p('#a83226', a + 2, b - 11, 7, 10);
          px.p('#ffe8a8', a + 3, b - 10, 4, 3);
          px.p('#d4a017', a + 2, b - 6, 7, 1);
          px.p('#3a2414', a, b - 14, 11, 2);
          px.p('#5a3a22', a, b - 14, 11, 1);
          px.p('#b91c1c', a + 27, b - 1, 2, 3);
          for (const i of [7, 14, 21]) wheel(px, a + i, b + 2, 3, '#b3261e');
          wheel(px, a + 26, b + 3, 2, '#b3261e');
          px.p('#cfd4da', a + 7, b + 1, 15, 1);
        }),
      },
      tender: {
        ax: 8,
        ay: 9,
        canvas: canvasOf(16, 15, (px) => {
          const a = 1;
          const b = 9;
          px.shadow(a + 6, b + 4, 8, 2);
          px.p('#0d1a2b', a, b + 1, 13, 2);
          wheel(px, a + 3, b + 3, 2, '#a83226');
          wheel(px, a + 10, b + 3, 2, '#a83226');
          px.p('#1f4e79', a, b - 5, 13, 7);
          px.p('#3c78b0', a, b - 5, 13, 1);
          px.p('#d4a017', a, b - 1, 13, 1);
          for (let i = 1; i < 12; i++) px.p(i % 3 ? '#1b1b1b' : '#3a3a3a', a + i, b - 6);
        }),
      },
      wagon: {
        ax: 9,
        ay: 9,
        canvas: canvasOf(19, 15, (px) => {
          const a = 1;
          const b = 9;
          px.shadow(a + 8, b + 4, 9, 2);
          px.p('#2a1a0e', a, b + 1, 16, 2);
          wheel(px, a + 4, b + 3, 2, '#3b3b3b');
          wheel(px, a + 12, b + 3, 2, '#3b3b3b');
          px.p('#8b5a2b', a, b - 5, 16, 7);
          for (let i = 0; i < 16; i += 4) px.p('#6e4423', a + i, b - 4, 1, 6);
          px.p('#a8743d', a, b - 5, 16, 1);
          px.p('#3a2414', a, b + 1, 16, 1);
          cargo(px, region, a + 1, b - 7, 15);
        }),
      },
    };
  }
  // Portrait: trains run down the screen, seen from above and a little from the front.
  return {
    loco: {
      ax: 7,
      ay: 15,
      canvas: canvasOf(15, 32, (px) => {
        const x = 1;
        px.shadow(7, 29, 6, 2);
        // Cab (rear, top)
        px.p('#8f281f', x, 1, 12, 10);
        px.p('#c94a3a', x + 1, 2, 10, 8);
        px.p('#3a2414', x - 1, 0, 14, 3);
        px.p('#ffe8a8', x + 3, 5, 6, 3);
        // Boiler
        for (let j = 11; j < 26; j++) {
          px.p('#163a5a', x + 1, j, 1, 1);
          px.p('#7fb6e6', x + 2, j, 2, 1);
          px.p('#4f8fcb', x + 4, j, 3, 1);
          px.p('#2f6aa1', x + 7, j, 2, 1);
          px.p('#1f4e79', x + 9, j, 2, 1);
        }
        for (const j of [14, 19, 24]) px.p('#d4a017', x + 1, j, 10, 1);
        px.p('#b8860b', x + 4, 16, 4, 3);
        px.p('#1b1b1b', x + 4, 21, 4, 4);
        px.p('#555555', x + 3, 21, 6, 1);
        // Smokebox front, lamp, buffer beam
        px.p('#2b2b2b', x + 1, 26, 10, 3);
        px.p('#ffe8a8', x + 5, 26, 2, 2);
        px.p('#b91c1c', x, 29, 12, 2);
        // Wheels on both sides
        for (const j of [8, 14, 20]) {
          px.p('#b3261e', x - 1, j, 1, 4);
          px.p('#b3261e', x + 12, j, 1, 4);
        }
      }),
    },
    tender: {
      ax: 7,
      ay: 7,
      canvas: canvasOf(15, 15, (px) => {
        const x = 1;
        px.shadow(7, 13, 6, 2);
        px.p('#1f4e79', x, 1, 12, 12);
        px.p('#3c78b0', x + 1, 1, 2, 12);
        for (let j = 2; j < 11; j++) for (let i = 3; i < 10; i++) px.p((i + j) % 3 ? '#1b1b1b' : '#3a3a3a', x + i, j);
        px.p('#a83226', x - 1, 3, 1, 3);
        px.p('#a83226', x + 12, 3, 1, 3);
        px.p('#a83226', x - 1, 9, 1, 3);
        px.p('#a83226', x + 12, 9, 1, 3);
      }),
    },
    wagon: {
      ax: 7,
      ay: 8,
      canvas: canvasOf(15, 17, (px) => {
        const x = 1;
        px.shadow(7, 15, 6, 2);
        px.p('#6e4423', x, 1, 12, 14);
        px.p('#a8743d', x, 1, 12, 1);
        px.p('#a8743d', x, 1, 1, 14);
        for (let j = 3; j < 14; j += 3) cargo(px, region, x + 2, j, 9);
        px.p('#3b3b3b', x - 1, 3, 1, 3);
        px.p('#3b3b3b', x + 12, 3, 1, 3);
        px.p('#3b3b3b', x - 1, 10, 1, 3);
        px.p('#3b3b3b', x + 12, 10, 1, 3);
      }),
    },
  };
}

export { TRAIN_LENGTH };
