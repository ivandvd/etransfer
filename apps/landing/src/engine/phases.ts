export const PHASES = [
  'blank',
  'source',
  'key',
  'encrypt',
  'digest',
  'place',
  'register',
  'grant',
  'retrieve',
  'open',
] as const

export type Phase = (typeof PHASES)[number]

export const phaseIndex = (p: Phase) => PHASES.indexOf(p)

/** True when `phase` is `q` or any later phase. */
export const atLeast = (phase: Phase, q: Phase) => phaseIndex(phase) >= phaseIndex(q)
