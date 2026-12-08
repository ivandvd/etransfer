import type { Lang } from '../i18n'
import type { PageKey, SubPageKey } from '../routes'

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
  /** the caption shown while a proof is on */
  proofLabel: string
  /** one caption per step of the run */
  steps: Record<'source' | 'key' | 'encrypt' | 'digest' | 'place' | 'register' | 'grant' | 'retrieve' | 'open', { title: string; text: string }>
}

export type ProofKey = 'node' | 'byte' | 'offline' | 'revoke'

export interface ProofCopy {
  key: ProofKey
  title: string
  body: string
  actions: Record<string, string>
}

export interface PageLink {
  label: string
  page: PageKey
  hash?: string
}

export type FeatureIcon = 'lock' | 'nodes' | 'key' | 'ledger'
export type Mark = 'yes' | 'partial' | 'no'
export type HeroArt = 'bloom' | 'film'

/** The short labels around the platform diagram. */
export interface DiagramCallouts {
  users: string
  patients: string
  his: string
  institutions: string
  portal: string
  hashes: string
  validators: string
  pseudonym: string
  rails: string
}

/** One plate of the platform diagram and its text box; key matches the diagram's layer groups. */
export interface DiagramLayer {
  key: 'l1' | 'l2' | 'l3' | 'l4' | 'base'
  title: string
  text: string
}

export interface Stat {
  value: string
  label: string
}

export interface Card {
  title: string
  text: string
}

export interface Feature {
  icon: FeatureIcon
  title: string
  text: string
}

export interface Faq {
  q: string
  a: string
}

export interface WhoTable {
  title: string
  lede: string
  columns: string[]
  columnsShort: string[]
  rows: { actor: string; marks: Mark[]; note: string }[]
  legend: Record<Mark, string>
}

export interface StandardsList {
  title: string
  lede: string
  groups: { heading: string; items: { term: string; text: string }[] }[]
}

export interface PageCopy {
  title: string
  description: string
  hero: { eyebrow: string; title: string; lede: string; cta: PageLink; art: HeroArt }
  statement: { title: string; text: string; stats?: Stat[]; note?: string }
  features?: { title: string; lede: string; items: Feature[] }
  list?: { title: string; items: Card[] }
  dark?: { label: string; title: string; text: string; cards: Card[] }
  table?: WhoTable
  standards?: StandardsList
  live?: { title: string; note: string }
  faq: { title: string; items: Faq[] }
  cta: { title: string; lede: string; button: PageLink }
}

export interface HomeCopy {
  title: string
  description: string
  hero: { title: string; lede: string; cta: PageLink }
  intro: { title: string; stats: Stat[]; note: string }
  platform: { title: string; lede: string; layers: DiagramLayer[]; callouts: DiagramCallouts; cta: PageLink }
  audiences: {
    label: string
    title: string
    lede: string
    body: string
    tabs: { name: string; title: string; text: string; cta: PageLink }[]
  }
  standards: { label: string; items: string[] }
  features: { title: string; lede: string; items: Feature[] }
  products: { label: string; title: string; paragraphs: string[]; cta: string; cards: { title: string; text: string; link: PageLink }[] }
  proofs: { title: string; tabs: PageLink[]; more: PageLink; cards: { key: ProofKey; title: string; text: string }[]; live: { title: string; note: string } }
  roadmap: { label: string; title: string; phases: { name: string; duration: string; text: string }[]; outcome: string; cta: PageLink }
  cta: { title: string; lede: string; button: PageLink }
}

export interface Copy {
  lang: Lang
  brand: { name: string; wordmark: string }
  utility: { langLabel: string; langTitle: string }
  nav: { items: PageLink[]; cta: PageLink; menu: string; close: string }
  home: HomeCopy
  pages: Record<SubPageKey, PageCopy>
  proofItems: ProofCopy[]
  live: { label: string }
  footer: {
    about: string
    contactTitle: string
    contactLink: PageLink
    standardsTitle: string
    standards: string[]
    productsTitle: string
    columns: { title: string; links: PageLink[] }[]
    legal: string
    note: string
  }
  figure: FigureCopy
}
