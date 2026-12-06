// Where the eight lenses are at a given moment.
//
// The lenses sit on a ring, each turned about its own radial axis like the
// blades of a pinwheel, and the whole ring turns slowly about the view axis.
// On top of that: the ring breathes in radius, every lens breathes in its
// turn and in depth, and the flower as a whole rocks a little about two axes.
// The pointer adds a small tilt (yaw, pitch) to that rocking.

export const PETALS = 8
/** radius of the ring the lens centres sit on */
export const RING_RADIUS = 1.66
/** the turn of each lens about its radial axis, in radians */
export const PETAL_TURN = 0.82
/** turn of the whole ring per unit of time, in radians */
export const SPIN = 0.03 * 2.2
/** how far the breathing goes */
export const WOBBLE = 2.25
/** the flower sits a touch left of the canvas middle */
export const OFFSET_X = -0.1

/**
 * Fills `out` with eight column-major 4x4 matrices: the lens's x, y and z
 * axes in the world, then its centre.
 */
export function lensMatrices(time: number, yaw: number, pitch: number, out: Float32Array): Float32Array {
  const spin = time * SPIN
  const rockY = yaw + Math.sin(time * 0.17) * 0.075 * WOBBLE
  const rockX = pitch + Math.sin(time * 0.13) * 0.055 * WOBBLE
  const cy = Math.cos(rockY)
  const sy = Math.sin(rockY)
  const cx = Math.cos(rockX)
  const sx = Math.sin(rockX)

  // rotate about y by rockY, then about x by rockX, and store as a column
  const put = (at: number, x: number, y: number, z: number, w: number, dx = 0) => {
    const rx = x * cy + z * sy
    const rz = -x * sy + z * cy
    out[at] = rx + dx
    out[at + 1] = y * cx - rz * sx
    out[at + 2] = y * sx + rz * cx
    out[at + 3] = w
  }

  for (let i = 0; i < PETALS; i++) {
    const o = (i * Math.PI) / 4 + spin
    const s = Math.sin(o)
    const c = Math.cos(o)
    const turn = PETAL_TURN + Math.sin(time * 0.37 + i * 0.62) * 0.085 * WOBBLE
    const u = Math.cos(turn)
    const d = Math.sin(turn)
    const r = RING_RADIUS + Math.sin(time * 0.33 + i * 0.8) * 0.042
    const base = i * 16
    put(base, s, c, 0, 0)
    put(base + 4, -c * u, s * u, d, 0)
    put(base + 8, c * d, -s * d, u, 0)
    put(base + 12, r * s, r * c, Math.sin(o * 2 + time * 0.24) * 0.1 * WOBBLE, 1, OFFSET_X)
  }
  return out
}
