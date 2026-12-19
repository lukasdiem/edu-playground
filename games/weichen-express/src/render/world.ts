/**
 * The still part of the picture: ground, water, fields, tracks, tunnel, stations and every object of
 * the scenery, drawn once per timetable into an off-screen canvas.
 */
import { sample } from '../logic/geometry.ts';
import { nodes, type Layout } from '../logic/network.ts';
import type { Prop, Scenery, StationSpot } from '../logic/scenery.ts';
import type { Season } from '../logic/season.ts';
import { AZULEJO, PALETTES, RAIL, type Palette } from './palette.ts';
import { hash2, noise, Pix } from './pixels.ts';
import { lookFor, type Look } from './seasons.ts';

/** How the current picture looks this time of year; set at the start of each `renderWorld` call. */
let look: Look = lookFor({ name: 'summer', festival: null }, 'andalucia');

export function renderWorld(layout: Layout, scenery: Scenery, canvas: HTMLCanvasElement, season: Season = { name: 'summer', festival: null }): void {
  look = lookFor(season, scenery.region);
  canvas.width = scenery.width;
  canvas.height = scenery.height;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  ctx.imageSmoothingEnabled = false;
  const px = new Pix(ctx);
  const pal = look.palette(PALETTES[scenery.region]);
  ground(px, scenery, pal);
  for (const f of scenery.fields) (scenery.region === 'valencia' ? riceField : field)(px, f.rect);
  for (const p of scenery.ponds) pond(px, p.x, p.y, p.rx, p.ry, pal);
  tracks(px, layout);
  for (const s of scenery.stations) platform(px, layout, s);
  tunnel(px, layout, scenery, pal);
  // Everything that stands up is drawn back to front.
  const items: { y: number; draw: () => void }[] = [];
  for (const prop of scenery.props) items.push({ y: prop.footprint.y1, draw: () => drawProp(px, prop, pal) });
  for (const s of scenery.stations) items.push({ y: s.building.y1, draw: () => building(px, layout, s, pal) });
  items.sort((a, b) => a.y - b.y).forEach((i) => i.draw());
  if (look.marigolds) for (const st of scenery.stations) marigolds(px, scenery, st);
}

/** Cempasúchil, the orange marigolds of the Día de Muertos, in front of every station. */
function marigolds(px: Pix, s: Scenery, st: StationSpot): void {
  const b = st.building;
  // Along the front of the building and around it, wherever the ground is free.
  for (let k = 0; k < 90; k++) {
    const i = Math.round(b.x0 - 6 + hash2(k, b.x0) * (b.x1 - b.x0 + 12));
    const j = Math.round(b.y0 - 4 + hash2(b.y1, k) * (b.y1 - b.y0 + 10));
    if (i < 0 || j < 0 || j + 2 >= s.height || i + 1 >= s.width) continue;
    if (s.mask[j * s.width + i] || s.mask[(j + 2) * s.width + i] || s.mask[j * s.width + i + 1]) continue;
    px.p('#3f7a32', i, j + 2);
    px.p(k % 3 === 0 ? '#ffb02e' : '#f27a0c', i, j, 2, 2);
    px.p('#ffd36b', i, j);
  }
}

function ground(px: Pix, s: Scenery, pal: Palette): void {
  for (let j = 0; j < s.height; j++) {
    for (let i = 0; i < s.width; i++) {
      const n = noise(i, j, 18) * 0.6 + noise(i, j, 5) * 0.3 + hash2(i, j) * 0.1;
      let col = pal.ground[Math.min(4, Math.floor(n * 5))] as string;
      const d = noise(i + 500, j + 300, 22);
      if (d > 0.72) col = d > 0.8 ? pal.dirt[0] : pal.dirt[1];
      if (look.snow > 0) {
        const sn = noise(i + 900, j + 40, 14) + (hash2(i, j) - 0.5) * 0.08;
        if (sn < look.snow) col = sn < look.snow - 0.08 ? SNOW[0] : SNOW[1];
      }
      px.p(col, i, j);
    }
  }
  // Flowers and grass tufts on free ground only.
  for (let k = 0; k < ((s.width * s.height) / 80) * look.flowers; k++) {
    const i = Math.floor(hash2(k, 1) * s.width);
    const j = Math.floor(hash2(k, 2) * s.height);
    if (s.mask[j * s.width + i]) continue;
    const t = hash2(k, 3);
    if (look.leaves.length > 0 && t > 0.7) px.p(look.leaves[k % look.leaves.length] as string, i, j);
    else if (t < 0.25) px.p(pal.flowers[k % pal.flowers.length] as string, i, j);
    else {
      px.p(pal.ground[0], i, j);
      px.p(pal.ground[1], i, j - 1);
    }
  }
}

function field(px: Pix, r: { x0: number; y0: number; x1: number; y1: number }): void {
  for (let j = Math.ceil(r.y0); j <= r.y1; j++) {
    for (let i = Math.ceil(r.x0); i <= r.x1; i++) {
      const row = (j - Math.ceil(r.y0)) % 3;
      const [furrow, a, b] = look.field;
      px.p(row === 0 ? furrow : hash2(i, j) > 0.5 ? a : b, i, j);
    }
  }
}

/** An arrozal: shallow water with rows of green rice shoots, a raised edge around it. */
function riceField(px: Pix, r: { x0: number; y0: number; x1: number; y1: number }): void {
  const x0 = Math.ceil(r.x0);
  const y0 = Math.ceil(r.y0);
  for (let j = y0; j <= r.y1; j++) {
    for (let i = x0; i <= r.x1; i++) {
      const edge = j === y0 || j >= r.y1 - 0 || i === x0 || i >= r.x1;
      const shoot = (j - y0) % 3 === 1 && (i - x0) % 2 === 0;
      const water = hash2(i, j) > 0.85 ? '#9fd3df' : '#5fa7bf';
      px.p(edge ? '#b39a62' : shoot ? (look.snow > 0 ? '#8a9a6a' : hash2(j, i) > 0.5 ? '#7fbf4a' : '#5f9f3a') : water, i, j);
    }
  }
}

function pond(px: Pix, cx: number, cy: number, rx: number, ry: number, pal: Palette): void {
  for (let j = -ry - 2; j <= ry + 2; j++) {
    for (let i = -rx - 2; i <= rx + 2; i++) {
      const d = (i * i) / (rx * rx) + (j * j) / (ry * ry);
      const w = noise(cx + i, cy + j, 4) * 0.25;
      if (d <= 1 + w) px.p(d > 0.8 + w ? pal.water[2] : j < -ry / 3 && i < 0 ? pal.water[1] : pal.water[0], cx + i, cy + j);
      else if (d <= 1.35 + w) px.p('#b9a87a', cx + i, cy + j);
    }
  }
  for (const [i, j] of [[-rx + 2, -2], [-rx + 4, 3], [rx - 3, -1]] as const) {
    for (let k = 0; k < 4; k++) px.p('#4a7a32', cx + i + (k % 2), cy + j - k);
    px.p('#6b4423', cx + i, cy + j - 4);
  }
  px.p('#ffffff', cx + 3, cy - 1, 3, 1);
  px.p('#ffffff', cx - 5, cy + 2, 2, 1);
}

function tracks(px: Pix, layout: Layout): void {
  const pieces = nodes(layout.root).map((n) => sample(n.path, 0.35));
  for (const poses of pieces) {
    for (const q of poses) {
      const nx = -Math.sin(q.angle);
      const ny = Math.cos(q.angle);
      for (let o = -6; o <= 6; o += 0.5) {
        const x = q.x + nx * o;
        const y = q.y + ny * o;
        const h = hash2(Math.round(x), Math.round(y));
        px.p(Math.abs(o) > 5 ? RAIL.ballastEdge : (RAIL.ballast[h > 0.6 ? 2 : h > 0.3 ? 1 : 0] as string), x, y);
      }
    }
  }
  for (const poses of pieces) {
    let last = -99;
    poses.forEach((q, k) => {
      const d = k * 0.35;
      if (d - last < 4) return;
      last = d;
      const nx = -Math.sin(q.angle);
      const ny = Math.cos(q.angle);
      const tx = Math.cos(q.angle);
      const ty = Math.sin(q.angle);
      for (let o = -4.5; o <= 4.5; o += 0.5) for (let w = 0; w < 2; w += 0.5) px.p(w < 0.6 ? RAIL.sleeper : RAIL.sleeperDark, q.x + nx * o + tx * w, q.y + ny * o + ty * w);
    });
  }
  for (const poses of pieces) {
    for (const q of poses) {
      const nx = -Math.sin(q.angle);
      const ny = Math.cos(q.angle);
      for (const o of [-2.5, 2.5]) {
        px.p(RAIL.rail, q.x + nx * o, q.y + ny * o);
        px.p(RAIL.railLight, q.x + nx * (o - 0.6), q.y + ny * (o - 0.6));
      }
    }
  }
}

function tunnel(px: Pix, layout: Layout, s: Scenery, pal: Palette): void {
  const { x, y } = s.tunnel;
  if (layout.orientation === 'landscape') {
    for (let j = -16; j <= 12; j++) for (let i = 0; i <= 14 - Math.max(0, Math.abs(j + 2) - 10); i++) px.p(pal.rock[hash2(i, j + y) > 0.5 ? 0 : 2], i, y + j);
    for (let j = -9; j <= 7; j++) for (let i = 0; i <= 10; i++) if ((j + 1) ** 2 / 64 + (i * i) / 140 <= 1) px.p(j < -6 ? '#2a2420' : '#14110e', i, y + j);
    for (let j = -12; j <= 9; j++) px.p(pal.rock[1], 12 - Math.max(0, Math.abs(j + 1) - 8), y + j);
  } else {
    for (let i = -16; i <= 12; i++) for (let j = 0; j <= 14 - Math.max(0, Math.abs(i + 2) - 10); j++) px.p(pal.rock[hash2(i + x, j) > 0.5 ? 0 : 2], x + i, j);
    for (let i = -9; i <= 7; i++) for (let j = 0; j <= 10; j++) if ((i + 1) ** 2 / 64 + (j * j) / 140 <= 1) px.p('#14110e', x + i, j);
    for (let i = -12; i <= 9; i++) px.p(pal.rock[1], x + i, 12 - Math.max(0, Math.abs(i + 1) - 8));
  }
}

function platform(px: Pix, layout: Layout, s: StationSpot): void {
  const r = s.platform;
  for (let j = Math.ceil(r.y0); j <= r.y1; j++) {
    for (let i = Math.ceil(r.x0); i <= r.x1; i++) {
      const q = ((i >> 1) + (j >> 1)) % 2;
      const edge = layout.orientation === 'landscape' ? j === Math.ceil(r.y0) : i === Math.ceil(r.x0);
      px.p(edge ? '#d9d2c3' : q ? AZULEJO.blue : AZULEJO.white, i, j);
    }
  }
  // Buffer stop at the end of the track.
  const [x, y] = s.end;
  if (layout.orientation === 'landscape') {
    px.p('#b91c1c', x + 1, y - 4, 3, 7);
    px.p('#f3efe6', x + 1, y - 2, 3, 1);
  } else {
    px.p('#b91c1c', x - 4, y + 1, 9, 3);
    px.p('#f3efe6', x - 1, y + 1, 3, 3);
  }
}

function roof(px: Pix, x: number, y: number, w: number, h: number, pal: Palette): void {
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const top = j < h / 2;
    px.p((top ? pal.roofLight[j % 2] : pal.roofDark[j % 2]) as string, x + i, y + j);
  }
  px.p(pal.roofLine, x, y + Math.floor(h / 2), w, 1);
  if (look.snow > 0) {
    for (let i = 0; i < w; i++) {
      const depth = 1 + (hash2(x + i, y) > 0.6 ? 1 : 0);
      px.p(SNOW[0], x + i, y, 1, depth);
      px.p(SNOW[1], x + i, y + depth, 1, 1);
    }
  }
  if (look.lights) for (let i = 1; i < w - 1; i += 2) px.p(LIGHTS[((i >> 1) + x) % LIGHTS.length] as string, x + i, y + h);
  if (look.papelPicado) {
    for (let i = 0; i + 3 <= w; i += 4) {
      const c = PICADO[((i >> 2) + x) % PICADO.length] as string;
      px.p(c, x + i, y + h, 3, 2);
      px.p(c, x + i + 1, y + h + 2, 1, 1);
    }
  }
}

const SNOW = ['#f4f7fb', '#d3dce8'] as const;
const LIGHTS = ['#ff4d4d', '#ffd84d', '#5fd35f', '#59a8ff'];
const PICADO = ['#e6408b', '#f2841a', '#8e44ad', '#2fbf71', '#f5d000', '#2d8fe0'];

function building(px: Pix, layout: Layout, s: StationSpot, pal: Palette): void {
  const b = s.building;
  const x = Math.ceil(b.x0);
  const w = Math.floor(b.x1 - b.x0);
  const h = Math.floor(b.y1 - b.y0);
  const facade = 11;
  const fy = Math.ceil(b.y0) + h - facade;
  px.shadow(x + w / 2, fy + facade + 1, w / 2 + 2, 3);
  px.p(pal.wall, x, fy, w, facade);
  for (let i = 0; i < w; i++) {
    px.p((i >> 1) % 2 ? AZULEJO.blue : AZULEJO.white, x + i, fy + facade - 2);
    px.p(AZULEJO.blue, x + i, fy + facade - 3);
  }
  const doors = layout.orientation === 'landscape' ? [6, 16, 26, 36] : [4, 12, 20];
  doors.forEach((ax, k) => {
    const door = layout.orientation === 'landscape' ? k === 1 || k === 2 : k === 1;
    const dw = door ? 5 : 4;
    px.p(door ? '#5a3b22' : '#7fb3d5', x + ax, fy + 2, dw, door ? 7 : 4);
    px.p(pal.wall, x + ax, fy + 2);
    px.p(pal.wall, x + ax + dw - 1, fy + 2);
    px.p(AZULEJO.ochre, x + ax, fy + 1, dw, 1);
  });
  roof(px, x - 2, Math.ceil(b.y0), w + 4, h - facade, pal);
  px.p('#f6c453', x + Math.floor(w / 2) - 1, Math.ceil(b.y0) + 2, 3, 3);
}

// ---------- Props ----------

export const ORANGE = ['#24572c', '#2c6e33', '#3b8a3e', '#4ea24c', '#6cbf5e'];
export const OLIVE = ['#4b5a3c', '#5d6d48', '#73845a', '#8a9a6e', '#a9b88c'];
export const OAK = ['#1f4424', '#285530', '#336638', '#3f7843', '#4f8a50'];
export const FIR = ['#0f2f22', '#17402c', '#1f5236', '#2a6442', '#36774e'];
export const PINE = ['#163a26', '#1d4a30', '#265c3a', '#307045', '#3d8352'];

function crown(px: Pix, a: number, cy: number, r: number, base: string[], deciduous = false): void {
  if (deciduous && look.bare) {
    bare(px, a, cy, r);
    return;
  }
  const pal = deciduous && look.autumn ? look.autumn : base;
  for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) {
    const d = Math.hypot(i, j * 1.05);
    if (d <= r + (hash2(a + i, cy + j) - 0.5) * 1.2) {
      const l = (-i - j * 1.4) / (2 * r) + (hash2(a * 3 + i, cy * 3 + j) - 0.5) * 0.5;
      let col = (d > r - 1 ? pal[0] : l > 0.35 ? pal[4] : l > 0 ? pal[3] : l > -0.35 ? pal[2] : pal[1]) as string;
      const h = hash2(a * 5 + i, cy * 7 + j);
      if (look.snow > 0 && l > 0.3 && j < 0) col = SNOW[h > 0.5 ? 0 : 1] as string;
      else if (look.blossom.length > 0 && h > 0.78) col = look.blossom[Math.floor(h * 97) % look.blossom.length] as string;
      px.p(col, a + i, cy + j);
    }
  }
}

/** A tree without leaves in winter: a few forked branches. */
function bare(px: Pix, a: number, cy: number, r: number): void {
  const wood = ['#4a3320', '#5e4430'];
  for (let k = 0; k < 5; k++) {
    const ang = -Math.PI / 2 + (k - 2) * 0.55;
    for (let t = 0; t < r; t++) {
      const x = a + Math.cos(ang) * t;
      const y = cy + r * 0.6 + Math.sin(ang) * t * 1.1;
      px.p(wood[t % 2] as string, x, y);
      if (look.snow > 0 && t > r - 3) px.p(SNOW[0], x, y - 1);
    }
  }
}

function drawProp(px: Pix, p: Prop, pal: Palette): void {
  const { x, y } = p;
  switch (p.kind) {
    case 'orange': {
      px.shadow(x + 2, y + 1, 5, 2);
      px.p('#5c3a1f', x - 1, y - 6, 3, 7);
      px.p('#7a4f2b', x - 1, y - 6, 1, 7);
      const cy = y - 11;
      crown(px, x, cy, 5, ORANGE);
      for (const [i, j] of [[-3, -2], [2, -3], [2, 1], [-1, 2], [-3, 1]].slice(0, 3 + ((x + y) % 3))) {
        px.p('#f0841a', x + (i ?? 0), cy + (j ?? 0), 2, 2);
        px.p('#ffc46b', x + (i ?? 0), cy + (j ?? 0));
      }
      return;
    }
    case 'olive':
      px.shadow(x + 2, y + 1, 5, 2);
      px.p('#5a4a3a', x - 1, y - 5, 2, 6);
      px.p('#6e5c48', x, y - 7, 2, 3);
      crown(px, x - 2, y - 9, 3, OLIVE);
      crown(px, x + 2, y - 10, 4, OLIVE);
      return;
    case 'oak':
      px.shadow(x + 2, y + 1, 6, 2);
      px.p('#4a3320', x - 1, y - 6, 3, 7);
      crown(px, x, y - 12, 6, OAK, true);
      return;
    case 'pine': {
      px.shadow(x + 2, y + 1, 5, 2);
      px.p('#4a3320', x - 1, y - 4, 2, 5);
      for (let j = 0; j < 18; j++) {
        const w = Math.round((j / 18) * 5) + (j % 4 === 3 ? -1 : 0);
        for (let i = -w; i <= w; i++) px.p((i < 0 ? PINE[3] : i === 0 ? PINE[2] : PINE[1]) as string, x + i, y - 21 + j);
      }
      return;
    }
    case 'cypress':
      px.shadow(x + 1, y + 1, 3, 1);
      for (let j = 0; j < 16; j++) {
        const w = Math.round(2.6 * Math.sin((Math.PI * (j + 1)) / 17) + 0.4);
        for (let i = -w; i <= w; i++) px.p(i < 0 ? '#2f5a2a' : i === 0 ? '#264d24' : '#1d3d1c', x + i, y - 1 - j);
      }
      return;
    case 'palm': {
      px.shadow(x + 3, y + 1, 5, 2);
      // A slightly bent trunk with rings, fronds hanging out from the top.
      for (let j = 0; j < 14; j++) px.p(j % 3 === 0 ? '#7a5a36' : '#94704a', x + Math.round(j / 7), y - j, 2, 1);
      const tx = x + 2;
      const ty = y - 14;
      const fronds: [number, number][] = [[-6, 2], [-5, -1], [-2, -4], [2, -4], [5, -1], [6, 2], [0, -5]];
      for (const [fx, fy] of fronds) {
        const n = 6;
        for (let k = 1; k <= n; k++) {
          const t = k / n;
          const sx = Math.round(tx + fx * t);
          const sy = Math.round(ty + fy * t + (fx === 0 ? 0 : t * t * 3));
          px.p(k === n ? '#3f7a2e' : fx < 0 ? '#5b9a3a' : '#4a8a32', sx, sy);
          if (k > 2 && k < n) px.p('#6fb04a', sx, sy - 1);
        }
      }
      px.p('#6a4a2a', tx - 1, ty, 3, 2);
      return;
    }
    case 'fir': {
      px.shadow(x + 2, y + 1, 5, 2);
      px.p('#4a3320', x - 1, y - 3, 2, 4);
      // Three tiers, snow on top in winter.
      for (let tier = 0; tier < 3; tier++) {
        const top = y - 24 + tier * 6;
        for (let j = 0; j < 9; j++) {
          const w = Math.round(((j + 1) / 9) * (3 + tier * 1.3));
          for (let i = -w; i <= w; i++) {
            let col = (i < 0 ? FIR[3] : i === 0 ? FIR[2] : FIR[1]) as string;
            if (j === 8) col = FIR[0] as string;
            if (look.snow > 0 && j < 3 && i <= 0) col = SNOW[(i + j) % 2] as string;
            px.p(col, x + i, top + j);
          }
        }
      }
      return;
    }
    case 'barraca':
      barraca(px, x, y, pal);
      return;
    case 'cactus': {
      px.shadow(x, y + 1, 4, 1);
      const pad = (i0: number, j0: number, w: number, h: number): void => {
        for (let q = 0; q < h; q++) for (let k = 0; k < w; k++) {
          const e = ((k - w / 2 + 0.5) / (w / 2)) ** 2 + ((q - h / 2 + 0.5) / (h / 2)) ** 2;
          if (e <= 1) px.p(k < w / 2 ? '#7aa15a' : '#5e8a45', i0 + k, j0 + q);
        }
      };
      pad(x - 2, y - 5, 5, 6);
      pad(x - 5, y - 9, 4, 5);
      pad(x + 1, y - 10, 4, 5);
      px.p('#e2475a', x - 4, y - 10);
      px.p('#f2c14e', x + 2, y - 11);
      return;
    }
    case 'rock':
      px.shadow(x + 1, y + 1, 3, 1);
      px.p(pal.rock[0], x - 3, y - 2, 6, 3);
      px.p(pal.rock[1], x - 2, y - 3, 4, 2);
      px.p(pal.rock[2], x - 3, y, 6, 1);
      return;
    case 'sheep':
    case 'cow':
      // Alive: drawn and moved by render/critters.ts.
      return;
    case 'crates':
      px.shadow(x + 4, y + 5, 5, 2);
      px.p('#7a4f28', x, y + 1, 7, 4);
      px.p('#9a6a3a', x, y - 2, 7, 3);
      for (const i of [1, 3, 5]) px.p('#f0841a', x + i, y - 2, 1, 2);
      px.p('#5c3a1f', x, y + 3, 7, 1);
      return;
    case 'house':
      house(px, x, y, p.w, pal);
      return;
    case 'church':
      church(px, x, y, pal);
      return;
    case 'windmill':
      windmill(px, x, y);
      return;
    case 'horreo':
      horreo(px, x, y, pal);
      return;
  }
}

function house(px: Pix, a: number, b: number, w: number, pal: Palette): void {
  const wall = 7;
  const h = 9;
  px.shadow(a + w / 2 + 2, b + wall + 1, w / 2 + 2, 3);
  px.p(pal.wall, a, b, w, wall);
  px.p(pal.wallShade, a, b + wall - 1, w, 1);
  px.p(pal.trim, a, b + wall - 2, w, 1);
  px.p('#5a3b22', a + Math.floor(w / 2) - 1, b + 2, 3, 5);
  px.p('#7fb3d5', a + 2, b + 2, 2, 2);
  if (w > 12) px.p('#7fb3d5', a + w - 4, b + 2, 2, 2);
  px.p('#3f8f4a', a + 1, b + 4, 2, 1);
  px.p('#e2475a', a + 2, b + 4);
  roof(px, a - 1, b - h, w + 2, h, pal);
  px.p(pal.roofLine, a - 1, b - 1, w + 2, 1);
  px.p('#e8dccb', a + w - 4, b - h + 1, 2, 3);
}

function church(px: Pix, a: number, b: number, pal: Palette): void {
  px.shadow(a + 8, b + 8, 10, 3);
  px.p(pal.wall, a, b, 14, 7);
  px.p(pal.trim, a, b + 5, 14, 1);
  px.p('#5a3b22', a + 5, b + 2, 4, 5);
  roof(px, a - 1, b - 6, 16, 6, pal);
  px.p(pal.wall, a + 9, b - 20, 6, 20);
  px.p(pal.wallShade, a + 14, b - 20, 1, 20);
  px.p('#5a3b22', a + 11, b - 17, 2, 3);
  px.p('#e2a23a', a + 11, b - 17, 2, 1);
  for (let j = 0; j < 4; j++) px.p(pal.roofLight[0], a + 9 + j / 2, b - 24 + j, 6 - j, 1);
  px.p('#3b3b3b', a + 12, b - 27, 1, 3);
  px.p('#3b3b3b', a + 11, b - 26, 3, 1);
}

function windmill(px: Pix, cx: number, b: number): void {
  px.shadow(cx, b, 7, 2);
  px.p('#f4efe6', cx - 5, b - 16, 10, 16);
  px.p('#d9d0c0', cx + 3, b - 16, 2, 16);
  px.p('#5a3b22', cx - 2, b - 7, 4, 7);
  px.p('#2b2b2b', cx - 6, b - 20, 12, 4);
  px.p('#444444', cx - 6, b - 20, 12, 1);
  // The sails turn: drawn by render/motion.ts.
}

/** The barraca of the Valencian huerta: white walls and a steep thatched roof with a little cross. */
function barraca(px: Pix, x: number, y: number, pal: Palette): void {
  px.shadow(x + 2, y + 2, 11, 3);
  px.p(pal.wall, x - 8, y - 7, 16, 8);
  px.p(pal.wallShade, x - 8, y, 16, 1);
  px.p(pal.trim, x - 2, y - 5, 4, 6);
  px.p('#7fb3d5', x - 6, y - 5, 2, 2);
  px.p('#7fb3d5', x + 4, y - 5, 2, 2);
  for (let j = 0; j < 12; j++) {
    const w = Math.round(1 + (j / 11) * 8.5);
    for (let i = -w; i <= w; i++) {
      const straw = (i + j) % 3 === 0 ? '#b8924a' : i < 0 ? '#e0c27a' : '#cfae62';
      px.p(look.snow > 0 && j < 4 ? (SNOW[0] as string) : straw, x + i, y - 19 + j);
    }
  }
  px.p('#8c6a32', x - 10, y - 8, 20, 1);
  px.p('#3b3b3b', x, y - 22, 1, 3);
  px.p('#3b3b3b', x - 1, y - 21, 3, 1);
}

function horreo(px: Pix, x: number, y: number, pal: Palette): void {
  px.shadow(x, y + 1, 8, 2);
  for (const i of [-6, -1, 4]) {
    px.p('#8e9296', x + i, y - 4, 2, 5);
    px.p('#b4b8bb', x + i - 1, y - 5, 4, 1);
  }
  px.p('#b9a585', x - 8, y - 11, 16, 6);
  for (let i = -7; i < 8; i += 2) px.p('#8f7b5c', x + i, y - 11, 1, 6);
  roof(px, x - 9, y - 14, 18, 4, pal);
  px.p('#d9d0c0', x - 1, y - 16, 2, 2);
}
