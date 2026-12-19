/**
 * Things in the landscape that move on their own: windmill sails turn and chimneys smoke. Drawn on a
 * layer above the world; with reduced motion they are drawn once and stand still.
 */
import type { Scenery } from '../logic/scenery.ts';
import { Pix } from './pixels.ts';

/** Seconds per drawn step: a gentle, painted pace like the colour cycling. */
const STEP = 0.1;

interface Puff {
  x: number;
  y: number;
  age: number;
}

export interface MotionView {
  draw(dt: number, still: boolean): void;
}

export function createMotionView(canvas: HTMLCanvasElement, scenery: Scenery): MotionView {
  canvas.width = scenery.width;
  canvas.height = scenery.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { draw: () => undefined };
  ctx.imageSmoothingEnabled = false;
  const px = new Pix(ctx);
  const mills = scenery.props.filter((p) => p.kind === 'windmill');
  const chimneys = scenery.props.filter((p) => p.kind === 'house').map((p) => ({ x: p.x + p.w - 3, y: p.y - 9 }));
  const puffs: Puff[] = [];
  let clock = 0;
  let step = -1;
  let emit = 0;

  function sails(cx: number, cy: number, angle: number): void {
    for (let arm = 0; arm < 4; arm++) {
      const a = angle + (arm * Math.PI) / 2;
      const ux = Math.cos(a);
      const uy = Math.sin(a) * 0.8;
      // The cloth sits on the trailing side of each arm.
      const nx = -Math.sin(a);
      const ny = Math.cos(a) * 0.8;
      for (let k = 2; k < 13; k++) {
        px.p('#6b4423', cx + ux * k, cy + uy * k);
        if (k > 4) for (const o of [1, 2]) px.p(o === 2 ? '#d9d0c0' : '#e9e2d0', cx + ux * k + nx * o, cy + uy * k + ny * o);
      }
    }
    px.p('#2b2b2b', cx - 1, cy - 1, 3, 3);
  }

  function paint(): void {
    ctx!.clearRect(0, 0, canvas.width, canvas.height);
    mills.forEach((m, i) => sails(m.x, m.y - 18, clock * 0.9 + i));
    for (const p of puffs) px.disc(p.x, p.y, 0.8 + p.age * 1.4, '#f2f2f2', Math.max(0, 0.7 - p.age * 0.3));
  }

  return {
    draw(dt, still) {
      if (still) {
        if (step !== 0) {
          step = 0;
          clock = 0;
          puffs.length = 0;
          paint();
        }
        return;
      }
      clock += dt;
      emit += dt;
      for (const p of puffs) {
        p.age += dt;
        p.y -= dt * 4;
        p.x += dt * 2.5;
      }
      while (puffs.length > 0 && (puffs[0]?.age ?? 0) > 2.2) puffs.shift();
      if (emit > 0.7) {
        emit = 0;
        for (const c of chimneys) puffs.push({ x: c.x, y: c.y, age: 0 });
      }
      const next = Math.floor(clock / STEP);
      if (next === step) return;
      step = next;
      paint();
    },
  };
}
