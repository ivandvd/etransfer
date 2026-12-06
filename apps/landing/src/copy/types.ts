import type { Lang } from '../i18n'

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

export type ProofKey = 'node' | 'byte' | 'offline' | 'revoke'

export interface ProofCopy {
  key: ProofKey
  title: string
  body: string
  actions: Record<string, string>
}

export interface Link {
  label: string
  href: string
}

export type FeatureIcon = 'lock' | 'nodes' | 'key' | 'ledger'

export interface Copy {
  lang: Lang
  brand: { name: string; wordmark: string }
  utility: {
    discover: string
    discoverHref: string
    help: string
    helpHref: string
    lang: string
    langHref: string
    langTitle: string
  }
  nav: { items: Link[]; cta: string; ctaHref: string; menu: string; close: string }
  hero: { title: string; lede: string; cta: string; ctaHref: string }
  intro: { title: string; stats: { value: string; label: string }[]; note: string }
  platform: {
    title: string
    lede: string
    items: { title: string; text: string }[]
    note: string
    controls: string
  }
  audiences: {
    label: string
    title: string
    lede: string
    body: string
    tabs: { name: string; title: string; text: string; cta: string; href: string }[]
  }
  standards: { label: string; items: string[] }
  features: { title: string; lede: string; items: { icon: FeatureIcon; title: string; text: string }[] }
  products: { label: string; title: string; paragraphs: string[]; cta: string; cards: { title: string; text: string; href: string }[] }
  proofs: {
    title: string
    tabs: Link[]
    more: string
    moreHref: string
    cards: { key: ProofKey; title: string; text: string }[]
    items: ProofCopy[]
  }
  roadmap: { label: string; title: string; phases: { name: string; duration: string; text: string }[]; outcome: string }
  cta: { title: string; lede: string; button: string; href: string }
  footer: {
    about: string
    contactTitle: string
    contactText: string
    columns: { title: string; links: Link[] }[]
    legal: string
    note: string
  }
  figure: FigureCopy
}
