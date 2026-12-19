/**
 * Colour cycling, the classic pixel-art way to bring a still picture to life (Mark Ferrari's water and
 * wind in 8-bit games): the world is drawn once, and only some palette colours change over time. Water
 * pixels run through a ramp of blues so glints travel across the pond; leaves and wheat swap between
 * two neighbouring shades while a gust of wind sweeps over the map.
 *
 * The layer reads the finished world picture, so it only ever touches pixels that are still visible as
 * water, leaves or wheat (never a house or a train in front of them). Nothing moves with reduced motion.
 */
import type { Palette } from './palette.ts';
import { hash2 } from './pixels.ts';
import { OAK, OLIVE, ORANGE, PINE } from './world.ts';

/** Seconds per colour step: slow enough to look painted, not like a video. */
const STEP = 0.14;

interface Cycler {
  index: Uint32Array;
  phase: Uint8Array;
  ramp: Uint32Array;
}

interface Swapper {
  index: Uint32Array;
  x: Float32Array;
  to: Uint32Array;
}

export interface AmbientView {
  draw(dt: number): void;
}

/** #rrggbb → a pixel in ImageData's little-endian RGBA order. */
function rgba(hex: string): number {
  const v = Number.parseInt(hex.slice(1), 16);
  return ((255 << 24) | ((v & 0xff) << 16) | (v & 0xff00) | (v >> 16)) >>> 0;
}

function mix(a: string, b: string, t: number): string {
  const pa = Number.parseInt(a.slice(1), 16);
  const pb = Number.parseInt(b.slice(1), 16);
  const ch = (s: number): number => Math.round(((pa >> s) & 0xff) * (1 - t) + ((pb >> s) & 0xff) * t);
  return `#${((ch(16) << 16) | (ch(8) << 8) | ch(0)).toString(16).padStart(6, '0')}`;
}

/**
 * `fall` lists colours of things drifting through the air for the season (snowflakes, petals, leaves);
 * they are only a few pixels each and never cover the station signs, which are HTML above the canvas.
 */
export function createAmbient(world: HTMLCanvasElement, canvas: HTMLCanvasElement, pal: Palette, fall: readonly string[] = []): AmbientView {
  const w = world.width;
  const h = world.height;
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const src = world.getContext('2d')?.getImageData(0, 0, w, h);
  if (!ctx || !src) return { draw: () => undefined };
  const pixels = new Uint32Array(src.data.buffer);
  const out = ctx.createImageData(w, h);
  const buf = new Uint32Array(out.data.buffer);

  // Water: deep, deep, deep, deep, mid, light, glint, light.
  const [deep, light, edge] = pal.water;
  const waterRamp = [deep, deep, deep, deep, mix(deep, light, 0.5), light, mix(light, '#ffffff', 0.6), light].map(rgba);
  const isWater = new Set([rgba(deep), rgba(light)]);

  // Leaves and wheat: each light shade knows its neighbour shade.
  const pairs: [string, string][] = [
    [ORANGE[3] ?? '', ORANGE[4] ?? ''],
    [OLIVE[3] ?? '', OLIVE[4] ?? ''],
    [OAK[3] ?? '', OAK[4] ?? ''],
    [PINE[3] ?? '', PINE[2] ?? ''],
    ['#2f5a2a', '#3d6e36'],
    ['#e3c25e', '#f2dc8c'],
    ['#d4ae48', '#e3c25e'],
  ];
  const swapTo = new Map<number, number>();
  for (const [a, b] of pairs) {
    if (!a || !b) continue;
    swapTo.set(rgba(a), rgba(b));
    if (!swapTo.has(rgba(b))) swapTo.set(rgba(b), rgba(a));
  }

  const wi: number[] = [];
  const wp: number[] = [];
  const li: number[] = [];
  const lx: number[] = [];
  const lt: number[] = [];
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      const c = pixels[i] ?? 0;
      if (isWater.has(c) && edge) {
        wi.push(i);
        // Diagonal bands with a little noise, so glints run across the water in waves.
        wp.push(Math.floor(x * 0.5 + y * 1.5 + hash2(x, y) * 3) & 7);
      } else if (swapTo.has(c) && hash2(x * 7, y * 3) > 0.4) {
        li.push(i);
        lx.push(x + y * 0.4 + hash2(y, x) * 10);
        lt.push(swapTo.get(c) ?? c);
      }
    }
  }
  const water: Cycler = { index: Uint32Array.from(wi), phase: Uint8Array.from(wp), ramp: Uint32Array.from(waterRamp) };
  const leaves: Swapper = { index: Uint32Array.from(li), x: Float32Array.from(lx), to: Uint32Array.from(lt) };

  let clock = 0;
  let step = -1;

  function paint(tick: number): void {
    buf.fill(0);
    for (let k = 0; k < water.index.length; k++) {
      buf[water.index[k] ?? 0] = water.ramp[((water.phase[k] ?? 0) + tick) & 7] ?? 0;
    }
    // A gust crosses the map from left to right about every six seconds.
    const front = ((tick * STEP) / 6) % 1;
    const gustX = front * (w + 120) - 60;
    for (let k = 0; k < leaves.index.length; k++) {
      const d = gustX - (leaves.x[k] ?? 0);
      // Leaves flutter while the gust passes: a band about 40 px wide, flickering per step.
      if (d > 0 && d < 40 && ((k + tick) & 1) === 0) buf[leaves.index[k] ?? 0] = leaves.to[k] ?? 0;
    }
    ctx!.putImageData(out, 0, 0);
    drift(tick * STEP);
  }

  // Drifting particles: position is a function of time, so nothing accumulates.
  const flakes = fall.length === 0 ? 0 : Math.round((w * h) / 900);
  function drift(time: number): void {
    for (let k = 0; k < flakes; k++) {
      const speed = 6 + hash2(k, 7) * 8;
      const y = (hash2(k, 3) * h + time * speed) % (h + 4) - 2;
      const x = (hash2(k, 5) * w + Math.sin(time * 0.8 + k) * 3 + time * 2) % w;
      ctx!.fillStyle = fall[k % fall.length] as string;
      ctx!.fillRect(Math.round(x), Math.round(y), 1, 1);
    }
  }

  return {
    draw(dt) {
      clock += dt;
      const next = Math.floor(clock / STEP);
      if (next === step) return;
      step = next;
      paint(step);
    },
  };
}
