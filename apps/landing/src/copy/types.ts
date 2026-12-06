import type { Lang } from '../i18n'

export type Mark = 'yes' | 'partial' | 'no'

export interface FigureCopy {
  hospitalA: string
  hospitalB: string
  sourceSub: string
  recipientSub: string
  nodes: string
  nodesShort: string
  off: string
  copies: (live: number, total: number) => string
  ledger: string
  ledgerSub: string
  entry: Record<'register' | 'grant' | 'revoke' | 'regrant' | 'repair', string>
  key: string
  digests: string
  root: string
  manifest: string
  capsule: string
  capsuleFor: string
  capsuleRevoked: string
  statusA: {
    source: string
    key: string
    encrypt: string
    digest: string
    place: string
    register: string
    offline: string
  }
  statusB: {
    idle: string
    granted: string
    retrieving: string
    open: string
    openFromNodes: string
    rejectedCopy: (blob: number, node: number) => string
    deniedRevoked: string
    deniedMissing: (count: number) => string
  }
  repairBlocked: string
  nothingToRepair: string
}

export interface ProofCopy {
  key: 'node' | 'byte' | 'offline' | 'revoke'
  title: string
  body: string
  actions: Record<string, string>
}

export interface Copy {
  lang: Lang
  brand: { name: string; tagline: string }
  nav: { how: string; why: string; who: string; standards: string; roadmap: string }
  langSwitch: { label: string; href: string; title: string }
  hero: { title: string; lede: string; primary: string; secondary: string; note: string }
  figure: FigureCopy
  journey: { title: string; steps: { title: string; body: string }[] }
  proofs: { title: string; intro: string; items: ProofCopy[] }
  why: { title: string; paragraphs: string[] }
  who: {
    title: string
    lede: string
    columns: string[]
    columnsShort: string[]
    rows: { actor: string; marks: Mark[]; note: string }[]
    legend: Record<Mark, string>
  }
  standards: {
    title: string
    lede: string
    groups: { heading: string; items: { term: string; text: string }[] }[]
  }
  roadmap: {
    title: string
    lede: string
    phases: { name: string; duration: string; text: string }[]
    outcome: string
  }
  footer: { status: string; note: string; made: string }
}
