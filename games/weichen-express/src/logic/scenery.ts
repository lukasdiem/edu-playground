/**
 * Where things stand in the landscape. Pure: the renderer draws what this returns.
 *
 * Nothing may stand on or next to a track, a station or a switch lever. Every object is placed with
 * its footprint (including the height it reaches up in the 3/4 view) against an occupancy mask, and
 * dropped if any pixel of it is taken. tests/unit/scenery.test.ts checks this for every layout.
 */
import { poseAt, sample, type Pose, type Pt, type Rect } from './geometry.ts';
import { endOf, nodes, stationsOf, switchesOf, type Layout } from './network.ts';
import type { Region } from './adaptive.ts';
import { createRng, pick, type Rng } from './rng.ts';
import { SIGNAL_AT } from './engine.ts';

/** Clearance around the centre line of a track (world px). */
export const TRACK_CLEARANCE = 9;

export type PropKind =
  | 'orange' | 'olive' | 'cypress' | 'oak' | 'pine' | 'house' | 'church' | 'windmill' | 'horreo' | 'cactus' | 'rock' | 'sheep' | 'cow' | 'crates' | 'palm' | 'fir' | 'barraca';

export interface Prop {
  kind: PropKind;
  /** Ground point (for houses: top-left corner of the front wall). */
  x: number;
  y: number;
  /** Width for houses; unused otherwise. */
  w: number;
  footprint: Rect;
}

export interface Pond {
  x: number;
  y: number;
  rx: number;
  ry: number;
}

export interface Field {
  rect: Rect;
}

export interface StationSpot {
  id: string;
  end: Pt;
  /** Building (roof and front wall) and the platform next to the track end. */
  building: Rect;
  platform: Rect;
}

export interface Lever {
  switchId: string;
  x: number;
  y: number;
  /** Where the switch itself is. */
  at: Pose;
}

export interface Scenery {
  width: number;
  height: number;
  region: Region;
  seed: number;
  tunnel: Pose;
  stations: StationSpot[];
  levers: Lever[];
  /** The signal next to the waiting position. */
  signal: { x: number; y: number };
  props: Prop[];
  ponds: Pond[];
  fields: Field[];
  /** 1 = taken (track, station, lever, object). Row-major, width × height. */
  mask: Uint8Array;
}

class Mask {
  readonly data: Uint8Array;
  constructor(
    readonly w: number,
    readonly h: number,
  ) {
    this.data = new Uint8Array(w * h);
  }
  mark(x: number, y: number): void {
    const i = Math.round(x);
    const j = Math.round(y);
    if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.data[j * this.w + i] = 1;
  }
  stamp(r: Rect): void {
    for (let j = Math.floor(r.y0); j <= Math.ceil(r.y1); j++) for (let i = Math.floor(r.x0); i <= Math.ceil(r.x1); i++) this.mark(i, j);
  }
  disc(x: number, y: number, r: number): void {
    for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j <= r * r) this.mark(x + i, y + j);
  }
  free(r: Rect): boolean {
    if (r.x0 < 0 || r.y0 < 0 || r.x1 >= this.w || r.y1 >= this.h) return false;
    for (let j = Math.floor(r.y0); j <= Math.ceil(r.y1); j++) for (let i = Math.floor(r.x0); i <= Math.ceil(r.x1); i++) if (this.data[j * this.w + i]) return false;
    return true;
  }
}

const rect = (x0: number, y0: number, x1: number, y1: number): Rect => ({ x0, y0, x1, y1 });

export function footprint(kind: PropKind, x: number, y: number, w = 14): Rect {
  switch (kind) {
    case 'orange':
      return rect(x - 6, y - 17, x + 6, y + 2);
    case 'olive':
      return rect(x - 6, y - 14, x + 6, y + 2);
    case 'cypress':
      return rect(x - 3, y - 18, x + 3, y + 2);
    case 'oak':
      return rect(x - 7, y - 18, x + 7, y + 2);
    case 'pine':
      return rect(x - 6, y - 21, x + 6, y + 2);
    case 'house':
      return rect(x - 2, y - 10, x + w + 2, y + 8);
    case 'church':
      return rect(x - 2, y - 27, x + 16, y + 8);
    case 'windmill':
      return rect(x - 12, y - 30, x + 12, y + 2);
    case 'horreo':
      return rect(x - 9, y - 14, x + 9, y + 2);
    case 'palm':
      return rect(x - 7, y - 21, x + 7, y + 2);
    case 'fir':
      return rect(x - 6, y - 25, x + 6, y + 2);
    case 'barraca':
      return rect(x - 10, y - 20, x + 10, y + 3);
    case 'cactus':
      return rect(x - 5, y - 11, x + 5, y + 2);
    case 'rock':
      return rect(x - 4, y - 4, x + 4, y + 2);
    case 'sheep':
      return rect(x - 3, y - 4, x + 4, y + 1);
    case 'cow':
      return rect(x - 5, y - 6, x + 6, y + 2);
    case 'crates':
      return rect(x - 1, y - 3, x + 8, y + 5);
  }
}

/** Station building and platform for a track that ends at `end`. */
export function stationSpot(layout: Layout, id: string, end: Pt): StationSpot {
  const [x, y] = end;
  if (layout.orientation === 'landscape') {
    return { id, end, platform: rect(x - 20, y + 4, x + 2, y + 10), building: rect(x + 5, y - 15, x + 51, y + 9) };
  }
  // Portrait: the track runs down; the station stands below its end, narrow and tall.
  return { id, end, platform: rect(x + 4, y - 20, x + 10, y + 2), building: rect(x - 15, y + 5, x + 15, y + 40) };
}

const WEIGHTS: Record<Region, { grove: PropKind; village: PropKind; scatter: PropKind[]; tall: PropKind; animal: PropKind }> = {
  andalucia: { grove: 'orange', village: 'house', scatter: ['olive', 'cypress', 'cactus', 'rock', 'olive'], tall: 'church', animal: 'sheep' },
  castilla: { grove: 'oak', village: 'house', scatter: ['oak', 'rock', 'cypress', 'rock'], tall: 'windmill', animal: 'sheep' },
  valencia: { grove: 'orange', village: 'house', scatter: ['palm', 'olive', 'palm', 'rock', 'cypress'], tall: 'barraca', animal: 'sheep' },
  pirineos: { grove: 'fir', village: 'house', scatter: ['fir', 'fir', 'rock', 'pine', 'fir'], tall: 'church', animal: 'cow' },
  galicia: { grove: 'pine', village: 'house', scatter: ['pine', 'rock', 'pine', 'oak'], tall: 'horreo', animal: 'cow' },
};

export function buildScenery(layout: Layout, region: Region, seed: number): Scenery {
  const W = layout.width;
  const H = layout.height;
  const mask = new Mask(W, H);
  const rng = createRng(seed);

  // Tracks.
  const tracks = nodes(layout.root);
  for (const n of tracks) for (const p of sample(n.path, 0.5)) mask.disc(p.x, p.y, TRACK_CLEARANCE);
  // Tunnel mouth.
  const tunnel = poseAt(layout.root.path, 6);
  mask.stamp(layout.orientation === 'landscape' ? rect(0, tunnel.y - 16, 14, tunnel.y + 12) : rect(tunnel.x - 14, 0, tunnel.x + 14, 14));

  // Stations (with room for the sign above them).
  const stations = stationsOf(layout).map((s) => stationSpot(layout, s.id, endOf(s)));
  for (const s of stations) {
    mask.stamp(s.platform);
    mask.stamp(layout.orientation === 'landscape' ? rect(s.building.x0 - 4, s.building.y0 - 6, W - 1, s.building.y1 + 3) : rect(s.building.x0 - 2, s.building.y0 - 4, s.building.x1 + 2, H - 1));
  }

  // Switch levers: a small stand beside each switch, never on a track.
  const levers: Lever[] = [];
  for (const sw of switchesOf(layout)) {
    const at = poseAt(sw.path, Number.MAX_SAFE_INTEGER);
    const nx = -Math.sin(at.angle);
    const ny = Math.cos(at.angle);
    const tx = Math.cos(at.angle);
    const ty = Math.sin(at.angle);
    let placed: Lever | null = null;
    for (const back of [10, 16, 6, 22, 2, 28]) {
      for (const side of [1, -1]) {
        for (const off of [14, 17, 20]) {
          const x = Math.round(at.x - tx * back + nx * off * side);
          const y = Math.round(at.y - ty * back + ny * off * side);
          const r = rect(x - 4, y - 9, x + 4, y + 2);
          if (placed === null && clearOfTracks(r, tracks, 5) && mask.free(r)) placed = { switchId: sw.id, x, y, at };
        }
      }
    }
    if (!placed) placed = { switchId: sw.id, x: Math.round(at.x), y: Math.round(at.y - 14), at };
    levers.push(placed);
    mask.stamp(rect(placed.x - 6, placed.y - 11, placed.x + 6, placed.y + 4));
  }

  // Signal at the waiting position, on whichever side is free.
  const sig = poseAt(layout.root.path, SIGNAL_AT + 14);
  const sides = [-1, 1].map((side) => ({ x: Math.round(sig.x - Math.sin(sig.angle) * 12 * side), y: Math.round(sig.y + Math.cos(sig.angle) * 12 * side) }));
  const signal = sides.find((c) => mask.free(rect(c.x - 2, c.y - 10, c.x + 2, c.y + 1))) ?? sides[0] ?? { x: 0, y: 0 };
  mask.stamp(rect(signal.x - 3, signal.y - 11, signal.x + 3, signal.y + 2));

  const props: Prop[] = [];
  const place = (kind: PropKind, x: number, y: number, w = 14): boolean => {
    const fp = footprint(kind, x, y, w);
    if (!mask.free(fp)) return false;
    mask.stamp(fp);
    props.push({ kind, x, y, w, footprint: fp });
    return true;
  };

  // Open spaces, farthest from tracks first: villages, ponds and groves go there.
  const spots = openSpots(mask, rng);
  const theme = WEIGHTS[region];
  const ponds: Pond[] = [];
  const fields: Field[] = [];

  // A village with a landmark.
  const village = spots.shift();
  if (village) {
    place(theme.tall, village.x, village.y + 6);
    for (let k = 0; k < 14; k++) {
      const x = Math.round(village.x + (rng() - 0.5) * 50);
      const y = Math.round(village.y + (rng() - 0.5) * 34);
      place('house', x, y, pick(rng, [12, 14, 16]));
    }
  }
  // A pond (or a field in Castilla).
  const second = spots.shift();
  if (second) {
    if (region === 'castilla') {
      const r = rect(second.x - 26, second.y - 10, second.x + 26, second.y + 10);
      if (mask.free(r)) {
        fields.push({ rect: r });
        mask.stamp(r);
      }
    } else {
      const pond: Pond = { x: second.x, y: second.y, rx: 12 + Math.floor(rng() * 5), ry: 5 + Math.floor(rng() * 2) };
      const r = rect(pond.x - pond.rx - 3, pond.y - pond.ry - 3, pond.x + pond.rx + 3, pond.y + pond.ry + 3);
      if (mask.free(r)) {
        ponds.push(pond);
        mask.stamp(r);
        for (let k = 0; k < 3; k++) place(theme.animal, Math.round(pond.x + (rng() - 0.5) * 40), Math.round(pond.y + pond.ry + 6 + rng() * 8));
      }
    }
  }
  // Groves in rows.
  for (const g of spots.slice(0, 2)) {
    const dx = theme.grove === 'pine' || theme.grove === 'fir' ? 12 : 14;
    for (let r = -2; r <= 2; r++) for (let c = -3; c <= 3; c++) place(theme.grove, g.x + c * dx + (r % 2 === 0 ? 0 : dx / 2), g.y + r * 13);
  }
  // Wheat fields in Castilla, rice fields (arrozales) in Valencia, wherever there is room.
  if (region === 'castilla' || region === 'valencia') {
    for (const s of spots.slice(2, 5)) {
      const r = rect(s.x - 18, s.y - 8, s.x + 18, s.y + 8);
      if (mask.free(r)) {
        fields.push({ rect: r });
        mask.stamp(r);
      }
    }
  }
  // Scatter.
  for (let k = 0; k < 500; k++) {
    const x = Math.floor(rng() * W);
    const y = Math.floor(rng() * H);
    place(pick(rng, theme.scatter), x, y);
  }
  // Orange crates near the grove in Andalucía.
  if (region === 'andalucia') for (let k = 0; k < 40 && props.filter((p) => p.kind === 'crates').length < 3; k++) place('crates', Math.floor(rng() * W), Math.floor(rng() * H));

  return { width: W, height: H, region, seed, tunnel, stations, levers, signal, props, ponds, fields, mask: mask.data };
}

function clearOfTracks(r: Rect, tracks: ReturnType<typeof nodes>, margin: number): boolean {
  for (const n of tracks) {
    for (const p of sample(n.path, 1)) {
      if (p.x >= r.x0 - margin && p.x <= r.x1 + margin && p.y >= r.y0 - margin && p.y <= r.y1 + margin) return false;
    }
  }
  return true;
}

/** Free points ordered by how much room they have around them (coarse distance transform). */
function openSpots(mask: Mask, rng: Rng): { x: number; y: number; room: number }[] {
  const out: { x: number; y: number; room: number }[] = [];
  const step = 6;
  for (let y = 12; y < mask.h - 6; y += step) {
    for (let x = 12; x < mask.w - 12; x += step) {
      let room = 0;
      for (let r = 4; r < 60; r += 4) {
        if (!mask.free({ x0: x - r, y0: y - r * 0.7, x1: x + r, y1: y + r * 0.7 })) break;
        room = r;
      }
      if (room >= 12) out.push({ x, y, room: room + rng() * 2 });
    }
  }
  out.sort((a, b) => b.room - a.room);
  // Keep spots apart from each other.
  const picked: typeof out = [];
  for (const s of out) if (picked.every((p) => Math.hypot(p.x - s.x, p.y - s.y) > 40)) picked.push(s);
  return picked;
}
