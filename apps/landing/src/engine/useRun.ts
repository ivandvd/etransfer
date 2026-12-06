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
  goto: (p: Phase) => void
  toggleNode: (n: number) => void
  repair: () => void
  restoreNodes: () => void
  flipByte: (target?: Corruption) => void
  restoreByte: () => void
  toggleOffline: () => void
  toggleRevoke: () => void
}

/** The opening run: one phase after another, then it holds at "registered". */
const INTRO: [Phase, number][] = [
  ['source', 0],
  ['key', 800],
  ['encrypt', 1700],
  ['digest', 2900],
  ['place', 4100],
  ['register', 6500],
]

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

  const driven = useRef(false)
  const phaseRef = useRef<Phase>('blank')
  const openTimer = useRef<number | null>(null)
  const chain = useRef<Promise<LedgerEntry[]>>(Promise.resolve([]))

  useEffect(() => {
    phaseRef.current = phase
  }, [phase])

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

  // The opening run, unless the reader has already scrolled into the steps.
  useEffect(() => {
    if (!study || driven.current) return
    const ids = INTRO.map(([p, t]) =>
      window.setTimeout(() => {
        if (!driven.current) setPhase(p)
      }, t),
    )
    return () => ids.forEach(clearTimeout)
  }, [study])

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

  const goto = useCallback((p: Phase) => {
    driven.current = true
    if (openTimer.current !== null) {
      clearTimeout(openTimer.current)
      openTimer.current = null
    }
    if (p === 'open' && !atLeast(phaseRef.current, 'retrieve')) {
      // fetch first, open a moment later, so the copies are seen travelling
      setPhase('retrieve')
      openTimer.current = window.setTimeout(() => {
        openTimer.current = null
        setPhase('open')
      }, 1200)
      return
    }
    setPhase(p)
  }, [])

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
