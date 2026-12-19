/** Polylines in world pixels: building track shapes, measuring them and walking along them. */
export type Pt = readonly [number, number];

export interface Pose {
  x: number;
  y: number;
  /** Heading in radians (0 = towards +x, π/2 = towards +y). */
  angle: number;
}

/** Straight piece, sampled about every pixel. */
export function straight(from: Pt, to: Pt): Pt[] {
  const n = Math.max(1, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1])));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) out.push([from[0] + ((to[0] - from[0]) * i) / n, from[1] + ((to[1] - from[1]) * i) / n]);
  return out;
}

/** S-shaped change of lane: leaves `from` heading along +x and arrives at `to` heading along +x. */
export function sCurve(from: Pt, to: Pt): Pt[] {
  const dx = (to[0] - from[0]) / 2;
  const p1: Pt = [from[0] + dx, from[1]];
  const p2: Pt = [to[0] - dx, to[1]];
  const n = Math.max(8, Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]) * 1.2));
  const out: Pt[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n;
    const a = (1 - u) ** 3;
    const b = 3 * u * (1 - u) ** 2;
    const c = 3 * u * u * (1 - u);
    const d = u ** 3;
    out.push([a * from[0] + b * p1[0] + c * p2[0] + d * to[0], a * from[1] + b * p1[1] + c * p2[1] + d * to[1]]);
  }
  return out;
}

/** Joins pieces into one polyline, dropping the duplicated joint points. */
export function join(...pieces: Pt[][]): Pt[] {
  const out: Pt[] = [];
  for (const piece of pieces) {
    for (const p of piece) {
      const last = out[out.length - 1];
      if (last && Math.abs(last[0] - p[0]) < 1e-6 && Math.abs(last[1] - p[1]) < 1e-6) continue;
      out.push(p);
    }
  }
  return out;
}

/** Follows a list of waypoints: straight where y stays, an S-curve where it changes. */
export function route(start: Pt, ...waypoints: Pt[]): Pt[] {
  let at = start;
  const pieces: Pt[][] = [];
  for (const w of waypoints) {
    pieces.push(Math.abs(w[1] - at[1]) < 0.5 ? straight(at, w) : sCurve(at, w));
    at = w;
  }
  return join(...pieces);
}

export function length(points: readonly Pt[]): number {
  let sum = 0;
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Pt;
    const b = points[i] as Pt;
    sum += Math.hypot(b[0] - a[0], b[1] - a[1]);
  }
  return sum;
}

/** Position and heading at distance `d` along the polyline (clamped to its ends). */
export function poseAt(points: readonly Pt[], d: number): Pose {
  if (points.length < 2) {
    const p = points[0] ?? [0, 0];
    return { x: p[0], y: p[1], angle: 0 };
  }
  let left = Math.max(0, d);
  for (let i = 1; i < points.length; i++) {
    const a = points[i - 1] as Pt;
    const b = points[i] as Pt;
    const seg = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (left <= seg || i === points.length - 1) {
      const t = seg === 0 ? 0 : Math.min(1, left / seg);
      return { x: a[0] + (b[0] - a[0]) * t, y: a[1] + (b[1] - a[1]) * t, angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
    }
    left -= seg;
  }
  const a = points[points.length - 2] as Pt;
  const b = points[points.length - 1] as Pt;
  return { x: b[0], y: b[1], angle: Math.atan2(b[1] - a[1], b[0] - a[0]) };
}

/** Evenly spaced samples (every `step` pixels) with their headings. */
export function sample(points: readonly Pt[], step: number): Pose[] {
  const total = length(points);
  const out: Pose[] = [];
  for (let d = 0; d <= total; d += step) out.push(poseAt(points, d));
  return out;
}

/** Swaps x and y: turns a landscape layout (left → right) into a portrait one (top → bottom). */
export function transpose(points: readonly Pt[]): Pt[] {
  return points.map(([x, y]) => [y, x] as Pt);
}

export interface Rect {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return a.x0 <= b.x1 && b.x0 <= a.x1 && a.y0 <= b.y1 && b.y0 <= a.y1;
}
