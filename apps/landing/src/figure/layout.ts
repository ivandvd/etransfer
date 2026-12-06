// The figure is laid out in design units on a 600 x 600 square and scaled
// to its container, so every position below is a plain number.

export const W = 600
export const H = 600

export const TILE = 44
export const GAP = 6
export const SLOT = 18
export const SLOT_GAP = 4

export const COL_M = 216
export const COL_W = 168
export const COL_N = 404

export const A_Y = 36
export const B_Y = 366
export const STATUS_A_Y = 238
export const STATUS_B_Y = 568

export const NODE_W = 44
export const NODE_GAP = 6
export const NODE_Y = 36
export const NODE_H = 134

export const LEDGER_Y = 250

export interface Pos {
  x: number
  y: number
}

export const aTile = (i: number): Pos => ({ x: (i % 3) * (TILE + GAP), y: A_Y + Math.floor(i / 3) * (TILE + GAP) })
export const bTile = (i: number): Pos => ({ x: (i % 3) * (TILE + GAP), y: B_Y + Math.floor(i / 3) * (TILE + GAP) })
export const nodeX = (n: number) => COL_N + n * (NODE_W + NODE_GAP)
export const slotPos = (n: number, s: number): Pos => ({
  x: nodeX(n) + 3 + (s % 2) * (SLOT + SLOT_GAP),
  y: NODE_Y + 3 + Math.floor(s / 2) * (SLOT + SLOT_GAP),
})
