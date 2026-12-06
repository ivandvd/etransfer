import { sha256Hex } from './study'

export type EntryKind = 'register' | 'grant' | 'revoke' | 'regrant' | 'repair'

export interface LedgerEntry {
  kind: EntryKind
  /** what the entry refers to: a root, a grant id, a count */
  ref: string
  prev: string
  hash: string
}

const GENESIS = '0'.repeat(64)

/** A real hash chain in the browser: each entry commits to the one before it. */
export async function appendEntry(chain: LedgerEntry[], kind: EntryKind, ref: string): Promise<LedgerEntry[]> {
  const prev = chain.length ? chain[chain.length - 1].hash : GENESIS
  const hash = await sha256Hex(new TextEncoder().encode(`${prev}|${chain.length}|${kind}|${ref}`))
  return [...chain, { kind, ref, prev, hash }]
}
