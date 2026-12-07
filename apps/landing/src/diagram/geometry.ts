// The platform diagram's shapes, in the 696 by 811 picture space it is drawn
// in. Everything is a 2:1 isometric projection: a step of one unit to the
// right moves 1 across and 0.5 down on the page, a step away moves 1 across
// the other way and 0.5 down.

export type Pt = [number, number]

const n = (v: number) => String(Math.round(v * 100) / 100)
export const poly = (pts: Pt[]) => 'M' + pts.map(([x, y]) => `${n(x)} ${n(y)}`).join('L') + 'Z'

/** A plate's top face: a diamond of half-width w (half-height w/2) with softened corners. */
export function diamond(cx: number, cy: number, w: number, soft = 8): string {
  const h = w / 2
  const v: Pt[] = [
    [cx, cy - h],
    [cx + w, cy],
    [cx, cy + h],
    [cx - w, cy],
  ]
  // the left and right corners are sharp (53 degrees), the top and bottom wide
  const inset = [soft * 0.4, soft, soft * 0.4, soft]
  let d = ''
  for (let i = 0; i < 4; i++) {
    const a = v[(i + 3) % 4]
    const b = v[i]
    const c = v[(i + 1) % 4]
    const len = Math.hypot(c[0] - b[0], c[1] - b[1])
    const k = inset[i] / len
    const start: Pt = [b[0] + (a[0] - b[0]) * k, b[1] + (a[1] - b[1]) * k]
    const end: Pt = [b[0] + (c[0] - b[0]) * k, b[1] + (c[1] - b[1]) * k]
    d += (i === 0 ? 'M' : 'L') + `${n(start[0])} ${n(start[1])}`
    d += `Q${n(b[0])} ${n(b[1])} ${n(end[0])} ${n(end[1])}`
  }
  return d + 'Z'
}

export interface Plate {
  cx: number
  cy: number
  w: number
  t: number
}

/** The left and right side faces of a plate of thickness t. */
export function sides(p: Plate): { left: string; right: string } {
  const h = p.w / 2
  const L: Pt = [p.cx - p.w, p.cy]
  const B: Pt = [p.cx, p.cy + h]
  const R: Pt = [p.cx + p.w, p.cy]
  return {
    left: poly([L, B, [B[0], B[1] + p.t], [L[0], L[1] + p.t]]),
    right: poly([B, R, [R[0], R[1] + p.t], [B[0], B[1] + p.t]]),
  }
}

/** The outline of a plate with its sides: a hexagon, for clipping and hit areas. */
export function plateOutline(p: Plate): string {
  const h = p.w / 2
  return poly([
    [p.cx, p.cy - h],
    [p.cx + p.w, p.cy],
    [p.cx + p.w, p.cy + p.t],
    [p.cx, p.cy + h + p.t],
    [p.cx - p.w, p.cy + p.t],
    [p.cx - p.w, p.cy],
  ])
}

export interface Cube {
  /** centre of the top face */
  x: number
  y: number
  /** half-width of the top face */
  w: number
  /** height of the sides */
  s: number
}

export function cubeFaces(c: Cube): { top: string; left: string; right: string; rim: string } {
  const h = c.w / 2
  const T: Pt = [c.x, c.y - h]
  const R: Pt = [c.x + c.w, c.y]
  const B: Pt = [c.x, c.y + h]
  const L: Pt = [c.x - c.w, c.y]
  return {
    top: poly([T, R, B, L]),
    left: poly([L, B, [B[0], B[1] + c.s], [L[0], L[1] + c.s]]),
    right: poly([B, R, [R[0], R[1] + c.s], [B[0], B[1] + c.s]]),
    rim: poly([L, B, R, [R[0], R[1] + c.s], [B[0], B[1] + c.s], [L[0], L[1] + c.s]]),
  }
}

/** Four cubes on a 2 by 2 footprint: back, left, right, front; each with its own height. */
export function cluster(cx: number, cy: number, w: number, heights: [number, number, number, number]): Cube[] {
  const h = w / 2
  return [
    { x: cx, y: cy - h, w, s: heights[0] },
    { x: cx - w, y: cy, w, s: heights[1] },
    { x: cx + w, y: cy, w, s: heights[2] },
    { x: cx, y: cy + h, w, s: heights[3] },
  ]
}

/** Centres of an isometric grid of count by count points, step px across. */
export function isoGrid(cx: number, cy: number, count: number, step: number): Pt[] {
  const out: Pt[] = []
  const half = (count - 1) / 2
  for (let i = 0; i < count; i++) {
    for (let j = 0; j < count; j++) {
      const u = i - half
      const v = j - half
      out.push([cx + (u - v) * step, cy + (u + v) * (step / 2)])
    }
  }
  return out
}

/** A small flat diamond (a tile) centred on a point. */
export function tile(x: number, y: number, w: number): string {
  return poly([
    [x, y - w / 2],
    [x + w, y],
    [x, y + w / 2],
    [x - w, y],
  ])
}

/** An ellipse of the isometric grid, as a path (rx = r, ry = r/2). */
export function ring(x: number, y: number, r: number): string {
  const ry = r / 2
  return `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0Z`
}

/**
 * A connector from a point on a lower plate up to a point on the plate
 * above: straight up for a while, then a bend that lands on the upper point.
 */
export function riser(from: Pt, to: Pt, straight = 0.35): string {
  const dy = from[1] - to[1]
  const mid: Pt = [from[0], from[1] - dy * straight]
  const c1: Pt = [from[0], from[1] - dy * (straight + 0.45)]
  const c2: Pt = [to[0], to[1] + dy * 0.2]
  return `M${n(from[0])} ${n(from[1])}L${n(mid[0])} ${n(mid[1])}C${n(c1[0])} ${n(c1[1])} ${n(c2[0])} ${n(c2[1])} ${n(to[0])} ${n(to[1])}`
}

/** A leader from a label's corner to a point on the picture: a horizontal run, then a diagonal. */
export function leader(from: Pt, to: Pt, run: number): string {
  const corner: Pt = [from[0] + run, from[1]]
  return `M${n(from[0])} ${n(from[1])}L${n(corner[0])} ${n(corner[1])}L${n(to[0])} ${n(to[1])}`
}

/** A light cone: from a tile on the plate below up to the footprint of a cluster above. */
export function cone(tileX: number, tileY: number, tileW: number, clusterX: number, clusterY: number, clusterW: number): string {
  return poly([
    [tileX - tileW, tileY],
    [tileX + tileW, tileY],
    [clusterX + clusterW, clusterY],
    [clusterX - clusterW, clusterY],
  ])
}
