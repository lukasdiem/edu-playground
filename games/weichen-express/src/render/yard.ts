/** Engine and wagons in the shunting yard, drawn with the same sprites as the trains on the line. */
import type { Region } from '../logic/adaptive.ts';
import type { Pose } from '../logic/geometry.ts';
import type { Layout } from '../logic/network.ts';
import { Pix } from './pixels.ts';
import { buildSprites } from './trains.ts';

export interface YardItem {
  kind: 'loco' | 'wagon';
  pose: Pose;
  /** A red frame round a wagon that was in the wrong place. */
  wrong?: boolean;
}

export interface YardView {
  draw(items: readonly YardItem[]): void;
}

export function createYardView(canvas: HTMLCanvasElement, layout: Layout, region: Region): YardView {
  canvas.width = layout.width;
  canvas.height = layout.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return { draw: () => undefined };
  ctx.imageSmoothingEnabled = false;
  const px = new Pix(ctx);
  const vertical = layout.orientation === 'portrait';
  const sprites = buildSprites(region, vertical);
  return {
    draw(items) {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      const sorted = [...items].sort((a, b) => a.pose.y - b.pose.y);
      for (const it of sorted) {
        const sprite = it.kind === 'loco' ? sprites.loco : sprites.wagon;
        const residual = vertical ? it.pose.angle - Math.PI / 2 : it.pose.angle;
        ctx.save();
        ctx.translate(Math.round(it.pose.x), Math.round(it.pose.y));
        ctx.rotate(Math.round(residual / (Math.PI / 16)) * (Math.PI / 16));
        if (it.wrong) {
          px.p('#b91c1c', -sprite.ax - 1, -sprite.ay - 1, sprite.canvas.width + 2, 1);
          px.p('#b91c1c', -sprite.ax - 1, -sprite.ay + sprite.canvas.height, sprite.canvas.width + 2, 1);
        }
        ctx.drawImage(sprite.canvas, -sprite.ax, -sprite.ay);
        ctx.restore();
      }
    },
  };
}
