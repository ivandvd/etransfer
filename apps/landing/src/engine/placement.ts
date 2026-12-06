import { INSTANCES, NODE_COUNT, REPLICAS } from './study'

/** Two distinct nodes per blob; every node ends up with six of the twelve blobs. */
export function basePlacement(i: number): [number, number] {
  const a = i % NODE_COUNT
  const offset = 1 + (Math.floor(i / NODE_COUNT) % (NODE_COUNT - 1))
  return [a, (a + offset) % NODE_COUNT]
}

export interface Added {
  blob: number
  node: number
  from: number
}

export interface Placement {
  /** blob -> live nodes holding a copy */
  holders: number[][]
  /** node -> blobs drawn in it (a dead node still shows what it held) */
  nodeBlobs: number[][]
  /** copies created by the repair job, with the node they were copied from */
  added: Added[]
  missing: number[]
  liveCopies: number
  repairBlocked: boolean
}

export function computePlacement(dead: ReadonlySet<number>, repaired: boolean): Placement {
  const holders = Array.from({ length: INSTANCES }, (_, i) => basePlacement(i).filter((n) => !dead.has(n)))
  const added: Added[] = []
  let repairBlocked = false
  if (repaired) {
    const live = Array.from({ length: NODE_COUNT }, (_, n) => n).filter((n) => !dead.has(n))
    const load = new Array<number>(NODE_COUNT).fill(0)
    for (const hs of holders) for (const n of hs) load[n]++
    for (let i = 0; i < INSTANCES; i++) {
      while (holders[i].length < REPLICAS) {
        const from = holders[i][0]
        if (from === undefined) break
        const candidates = live
          .filter((n) => !holders[i].includes(n) && load[n] < INSTANCES - 1)
          .sort((a, b) => load[a] - load[b])
        if (!candidates.length) {
          repairBlocked = true
          break
        }
        const n = candidates[0]
        holders[i].push(n)
        load[n]++
        added.push({ blob: i, node: n, from })
      }
    }
  }
  const nodeBlobs = Array.from({ length: NODE_COUNT }, (_, n) => {
    const list: number[] = []
    for (let i = 0; i < INSTANCES; i++) {
      const has = dead.has(n) ? basePlacement(i).includes(n) : holders[i].includes(n)
      if (has) list.push(i)
    }
    return list
  })
  const missing: number[] = []
  holders.forEach((hs, i) => {
    if (!hs.length) missing.push(i)
  })
  const liveCopies = holders.reduce((s, hs) => s + hs.length, 0)
  return { holders, nodeBlobs, added, missing, liveCopies, repairBlocked }
}
