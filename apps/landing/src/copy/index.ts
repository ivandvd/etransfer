import type { Lang } from '../i18n'
import type { Copy } from './types'
import { pl } from './pl'
import { en } from './en'

export const COPY: Record<Lang, Copy> = { pl, en }
export type {
  Copy,
  FigureCopy,
  ProofCopy,
  ProofKey,
  FeatureIcon,
  PageLink,
  PageCopy,
  HomeCopy,
  Mark,
  HeroArt,
  DiagramCallouts,
  DiagramLayer,
  Stat,
  Card,
  Feature,
  Faq,
  WhoTable,
  StandardsList,
} from './types'
