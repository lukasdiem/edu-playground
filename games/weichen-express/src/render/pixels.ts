/** Drawing in world pixels on a canvas that the page scales up without smoothing. */
import { hash2 } from '../logic/rng.ts';

export class Pix {
  constructor(readonly ctx: CanvasRenderingContext2D) {}

  /** Fill a rectangle of whole pixels. */
  p(color: string, x: number, y: number, w = 1, h = 1): void {
    this.ctx.fillStyle = color;
    this.ctx.fillRect(Math.round(x), Math.round(y), w, h);
  }

  shadow(x: number, y: number, rx: number, ry: number, alpha = 0.3): void {
    const c = this.ctx;
    c.fillStyle = `rgba(40, 30, 10, ${alpha})`;
    c.beginPath();
    c.ellipse(x, y, Math.max(1, rx), Math.max(1, ry), 0, 0, Math.PI * 2);
    c.fill();
  }

  disc(x: number, y: number, r: number, color: string, alpha = 1): void {
    const c = this.ctx;
    c.globalAlpha = alpha;
    c.fillStyle = color;
    c.beginPath();
    c.arc(x, y, r, 0, Math.PI * 2);
    c.fill();
    c.globalAlpha = 1;
  }
}

/** Smooth value noise in [0, 1). */
export function noise(x: number, y: number, scale: number): number {
  const i = Math.floor(x / scale);
  const j = Math.floor(y / scale);
  const fx = x / scale - i;
  const fy = y / scale - j;
  const a = hash2(i, j);
  const b = hash2(i + 1, j);
  const c = hash2(i, j + 1);
  const d = hash2(i + 1, j + 1);
  const u = fx * fx * (3 - 2 * fx);
  const v = fy * fy * (3 - 2 * fy);
  return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
}

export { hash2 };
