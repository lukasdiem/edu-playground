/**
 * Pixel sprites for the animals and their little pop-up effects, drawn every frame on their own canvas
 * between the world and the trains. Sprites face right; `face = -1` mirrors them.
 */
import type { Critter, Herd, Pop } from '../logic/critters.ts';
import { Pix } from './pixels.ts';

type Q = (color: string, dx: number, dy: number, w?: number, h?: number) => void;

const BUTTERFLY = ['#f4e04d', '#ffffff', '#e2475a', '#8fd3ff'];

export interface CritterView {
  draw(herd: Herd): void;
}

export function createCritterView(canvas: HTMLCanvasElement, width: number, height: number): CritterView {
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { draw: () => undefined };
  ctx.imageSmoothingEnabled = false;
  const px = new Pix(ctx);

  function sprite(c: Critter): void {
    const fx = Math.round(c.x);
    const fy = Math.round(c.y - c.z);
    const q: Q = (color, dx, dy, w = 1, h = 1) => px.p(color, c.face === 1 ? fx + dx : fx - dx - w + 1, fy + dy, w, h);
    const step = Math.floor(c.age * 6) % 2;
    const moving = c.state === 'walk';
    if (c.z > 0.5 && c.kind !== 'stork') px.shadow(c.x, c.y + 1, 2, 1, 0.25);
    switch (c.kind) {
      case 'sheep': {
        px.shadow(c.x, c.y + 1, 3, 1);
        const graze = c.state === 'idle' && Math.floor(c.age / 2) % 3 === 0;
        q('#2b2b2b', -2, -1, 1, 2 - (moving ? step : 0));
        q('#2b2b2b', 2, -1, 1, 2 - (moving ? 1 - step : 0));
        q('#f4f1ea', -3, -5, 6, 4);
        q('#ffffff', -2, -6, 4, 1);
        q('#dcd6cb', -3, -2, 6, 1);
        q('#2b2b2b', 3, graze ? -3 : -5, 2, 2);
        return;
      }
      case 'cow': {
        px.shadow(c.x, c.y + 1, 5, 1);
        q('#2b2b2b', -3, -1, 1, 2 - (moving ? step : 0));
        q('#2b2b2b', 2, -1, 1, 2 - (moving ? 1 - step : 0));
        q('#f4f1ea', -4, -6, 8, 5);
        q('#3b2a20', -2, -6, 3, 2);
        q('#3b2a20', 1, -3, 2, 2);
        q('#c9a07a', 4, -6, 2, 3);
        q('#e8a3a3', 5, -4, 1, 1);
        // Tail swish.
        q('#3b2a20', -5, Math.floor(c.age * 2) % 2 ? -5 : -4, 1, 3);
        return;
      }
      case 'hen': {
        px.shadow(c.x, c.y + 1, 2, 1);
        const peck = c.state === 'peck' && step === 1;
        q('#e2a23a', -1, -1, 1, 1);
        q('#e2a23a', 1, -1, 1, 1);
        q('#f4f1ea', -2, -4, 4, 3);
        q('#d9d0c0', -3, -5, 1, 2);
        q('#f4f1ea', 1, peck ? -3 : -6, 2, 2);
        q('#e2475a', 1, peck ? -4 : -7, 2, 1);
        q('#e2a23a', 3, peck ? -2 : -5, 1, 1);
        return;
      }
      case 'chick':
        q('#e2a23a', 0, -1, 1, 1);
        q('#f6d743', -1, -3, 3, 2);
        q('#f6d743', 1, -4, 1, 1);
        q('#e2a23a', 2, -3, 1, 1);
        return;
      case 'egg': {
        const wob = c.state === 'wobble' ? (step ? 1 : -1) : 0;
        px.shadow(c.x, c.y + 1, 2, 1, 0.2);
        q('#f3ead8', -1 + wob, -3, 2, 3);
        q('#ffffff', -1 + wob, -3, 1, 1);
        if (c.state === 'wobble' && c.t < 1) q('#8d8577', wob, -2, 1, 1);
        return;
      }
      case 'cat': {
        px.shadow(c.x, c.y + 1, 2, 1);
        q('#d98a3a', -2, -4, 3, 4);
        q('#e9a85a', -1, -3, 1, 2);
        q('#d98a3a', 0, -7, 3, 3);
        q('#d98a3a', 0, -8, 1, 1);
        q('#d98a3a', 2, -8, 1, 1);
        q('#2b2b2b', 1, -6, 1, 1);
        // Tail flick.
        if (Math.floor(c.age * 1.5) % 3 === 0) q('#b86f28', -4, -3, 2, 1);
        else q('#b86f28', -3, -5, 1, 3);
        return;
      }
      case 'rabbit': {
        px.shadow(c.x, c.y + 1, 2, 1);
        q('#a58b6c', -2, -3, 4, 3);
        q('#ffffff', -3, -3, 1, 1);
        q('#a58b6c', 1, -5, 2, 2);
        q('#8f775a', 1, -8, 1, 3);
        q('#8f775a', 2, -7, 1, 2);
        q('#2b2b2b', 2, -5, 1, 1);
        return;
      }
      case 'duck':
      case 'duckling': {
        const big = c.kind === 'duck';
        q('#8cc3df', -3, 0, big ? 7 : 4, 1);
        if (big) {
          q('#8c6e4a', -3, -2, 6, 2);
          q('#5a4a3a', -3, -2, 2, 1);
          q('#2f6b3a', 2, -4, 2, 2);
          q('#e2a23a', 4, -3, 1, 1);
        } else {
          q('#f6d743', -1, -2, 3, 2);
          q('#f6d743', 1, -3, 1, 1);
          q('#e2a23a', 2, -2, 1, 1);
        }
        return;
      }
      case 'frog':
        q('#5b9a3a', -1, -2, 3, 2);
        q('#3f7a2a', -2, -1, 1, 1);
        q('#3f7a2a', 2, -1, 1, 1);
        q('#e8f0c8', -1, -3, 1, 1);
        q('#e8f0c8', 1, -3, 1, 1);
        return;
      case 'stork': {
        if (c.state === 'fly') {
          const up = Math.floor(c.age * 4) % 2 === 0;
          px.shadow(c.x, c.y + 26, 4, 1, 0.15);
          q('#f4f1ea', -3, -2, 6, 2);
          q('#2b2b2b', -2, up ? -4 : 0, 5, 1);
          q('#2b2b2b', -1, up ? -3 : -1, 3, 1);
          q('#f4f1ea', 3, -3, 2, 1);
          q('#d9482f', 5, -3, 2, 1);
          q('#d9482f', -5, -1, 2, 1);
          return;
        }
        q('#f4f1ea', -1, -7, 3, 4);
        q('#2b2b2b', -2, -5, 1, 2);
        q('#f4f1ea', 1, -9, 2, 2);
        q('#d9482f', 3, -8, 2, 1);
        q('#d9482f', 0, -3, 1, 3);
        return;
      }
      case 'butterfly': {
        const open = Math.floor(c.age * 8) % 2 === 0;
        const col = BUTTERFLY[c.id % BUTTERFLY.length] ?? '#ffffff';
        q('#2b2b2b', 0, -1, 1, 2);
        if (open) {
          q(col, -2, -2, 2, 2);
          q(col, 1, -2, 2, 2);
        } else {
          q(col, -1, -3, 1, 2);
          q(col, 1, -3, 1, 2);
        }
        return;
      }
    }
  }

  function nest(c: Critter): void {
    px.p('#7a5a3a', Math.round(c.homeX) - 3, Math.round(c.homeY) - 1, 7, 2);
    px.p('#5c3f24', Math.round(c.homeX) - 2, Math.round(c.homeY), 5, 1);
  }

  function effect(p: Pop): void {
    const x = Math.round(p.x);
    const y = Math.round(p.y - p.age * 8);
    ctx!.globalAlpha = Math.max(0, 1 - p.age / 1.1);
    switch (p.effect) {
      case 'heart':
        px.p('#e2475a', x - 2, y, 2, 2);
        px.p('#e2475a', x + 1, y, 2, 2);
        px.p('#e2475a', x - 1, y + 2, 3, 1);
        px.p('#e2475a', x, y + 3, 1, 1);
        px.p('#ffffff', x - 2, y, 1, 1);
        break;
      case 'note':
        px.p('#2b2b2b', x, y + 3, 2, 2);
        px.p('#2b2b2b', x + 1, y, 1, 3);
        px.p('#2b2b2b', x + 2, y, 1, 1);
        break;
      case 'sparkle':
        px.p('#ffe08a', x, y - 1, 1, 3);
        px.p('#ffe08a', x - 1, y, 3, 1);
        px.p('#ffffff', x, y, 1, 1);
        break;
      case 'splash': {
        const r = 2 + p.age * 6;
        ctx!.strokeStyle = '#d6ecf7';
        ctx!.lineWidth = 1;
        ctx!.beginPath();
        ctx!.ellipse(p.x, p.y, r, r * 0.45, 0, 0, Math.PI * 2);
        ctx!.stroke();
        break;
      }
      case 'crack':
        px.p('#f3ead8', x - 3, Math.round(p.y) - 1, 1, 1);
        px.p('#f3ead8', x + 2, Math.round(p.y) - 2, 1, 1);
        px.p('#ffe08a', x, y - 2, 1, 1);
        break;
      case 'dust':
        px.disc(p.x - p.age * 6, p.y - 1, 1 + p.age * 2, '#d9c9a3', 0.7);
        break;
    }
    ctx!.globalAlpha = 1;
  }

  return {
    draw(herd) {
      ctx.clearRect(0, 0, width, height);
      for (const c of herd.list) if (c.kind === 'stork') nest(c);
      const visible = herd.list.filter((c) => c.state !== 'hidden');
      // Back to front; flying animals on top.
      visible.sort((a, b) => (a.kind === 'stork' && a.state === 'fly' ? 1 : 0) - (b.kind === 'stork' && b.state === 'fly' ? 1 : 0) || a.y - b.y);
      for (const c of visible) sprite(c);
      for (const p of herd.pops) effect(p);
    },
  };
}
