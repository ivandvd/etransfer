import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { atLeast, type Phase } from './phases'
import { buildStudy, retrieve, type Corruption, type Retrieval, type Study } from './study'
import { basePlacement, computePlacement, type Placement } from './placement'
import { appendEntry, type EntryKind, type LedgerEntry } from './ledger'

export type RepairOutcome = 'done' | 'blocked' | 'nothing' | null

export interface RunApi {
  study: Study | null
  phase: Phase
  dead: number[]
  repaired: boolean
  corrupt: Corruption | null
  aOffline: boolean
  revoked: boolean
  ledger: LedgerEntry[]
  placement: Placement
  result: Retrieval | null
  lastRepair: RepairOutcome
  /** true while a proof is switched on; the run then holds at "open" instead of replaying */
  held: boolean
  goto: (p: Phase) => void
  toggleNode: (n: number) => void
  repair: () => void
  restoreNodes: () => void
  flipByte: (target?: Corruption) => void
  restoreByte: () => void
  toggleOffline: () => void
  toggleRevoke: () => void
}

/** The run plays through once, holds on the open study, then plays again. */
const LOOP: [Phase, number][] = [
  ['blank', 0],
  ['source', 400],
  ['key', 2800],
  ['encrypt', 5200],
  ['digest', 7600],
  ['place', 10000],
  ['register', 13400],
  ['grant', 15800],
  ['retrieve', 18200],
  ['open', 21000],
]
const LOOP_LENGTH = 28000

export function useRun(): RunApi {
  const [study, setStudy] = useState<Study | null>(null)
  const [phase, setPhase] = useState<Phase>('blank')
  const [dead, setDead] = useState<number[]>([])
  const [repaired, setRepaired] = useState(false)
  const [corrupt, setCorrupt] = useState<Corruption | null>(null)
  const [aOffline, setAOffline] = useState(false)
  const [revoked, setRevoked] = useState(false)
  const [ledger, setLedger] = useState<LedgerEntry[]>([])
  const [result, setResult] = useState<Retrieval | null>(null)
  const [lastRepair, setLastRepair] = useState<RepairOutcome>(null)

  const chain = useRef<Promise<LedgerEntry[]>>(Promise.resolve([]))
  const held = dead.length > 0 || corrupt !== null || aOffline || revoked

  // Build the study once, then write the first two ledger entries.
  useEffect(() => {
    let alive = true
    buildStudy().then(async (s) => {
      if (!alive) return
      setStudy(s)
      chain.current = appendEntry([], 'register', s.root).then((c) => appendEntry(c, 'grant', s.grantId))
      const entries = await chain.current
      if (alive) setLedger(entries)
    })
    return () => {
      alive = false
    }
  }, [])

  // The loop, unless a proof holds the run on the open study.
  useEffect(() => {
    if (!study) return
    if (held) {
      setPhase('open')
      return
    }
    let ids: number[] = []
    const play = () => {
      ids = LOOP.map(([p, t]) => window.setTimeout(() => setPhase(p), t))
      ids.push(window.setTimeout(play, LOOP_LENGTH))
    }
    play()
    return () => ids.forEach(clearTimeout)
  }, [study, held])

  const placement = useMemo(() => computePlacement(new Set(dead), repaired), [dead, repaired])

  // Hospital B's retrieval, recomputed whenever the conditions change.
  useEffect(() => {
    if (!study || !atLeast(phase, 'retrieve')) {
      setResult(null)
      return
    }
    let alive = true
    retrieve(study, placement.holders, corrupt, revoked).then((r) => {
      if (alive) setResult(r)
    })
    return () => {
      alive = false
    }
  }, [study, phase, placement, corrupt, revoked])

  const addEntry = useCallback((kind: EntryKind, ref: string) => {
    chain.current = chain.current.then((c) => appendEntry(c, kind, ref))
    chain.current.then(setLedger)
  }, [])

  const goto = useCallback((p: Phase) => setPhase(p), [])

  const toggleNode = useCallback((n: number) => {
    setDead((d) => (d.includes(n) ? d.filter((x) => x !== n) : [...d, n]))
    setLastRepair(null)
  }, [])

  const repair = useCallback(() => {
    const next = computePlacement(new Set(dead), true)
    if (next.added.length === 0) {
      setLastRepair(next.repairBlocked ? 'blocked' : 'nothing')
      return
    }
    setRepaired(true)
    setLastRepair(next.repairBlocked ? 'blocked' : 'done')
    addEntry('repair', String(next.added.length))
  }, [dead, addEntry])

  const restoreNodes = useCallback(() => {
    setDead([])
    setRepaired(false)
    setLastRepair(null)
  }, [])

  const flipByte = useCallback(
    (target?: Corruption) => {
      if (target) {
        setCorrupt(target)
        return
      }
      const blob = 6
      const node = placement.holders[blob][0] ?? basePlacement(blob)[0]
      setCorrupt({ blob, node })
    },
    [placement],
  )

  const restoreByte = useCallback(() => setCorrupt(null), [])
  const toggleOffline = useCallback(() => setAOffline((v) => !v), [])

  const toggleRevoke = useCallback(() => {
    if (!study) return
    const next = !revoked
    setRevoked(next)
    addEntry(next ? 'revoke' : 'regrant', study.grantId)
  }, [study, revoked, addEntry])

  return {
    study,
    phase,
    dead,
    repaired,
    corrupt,
    aOffline,
    revoked,
    ledger,
    placement,
    result,
    lastRepair,
    held,
    goto,
    toggleNode,
    repair,
    restoreNodes,
    flipByte,
    restoreByte,
    toggleOffline,
    toggleRevoke,
  }
}
