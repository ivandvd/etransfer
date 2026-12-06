import dirs from './routes.json'
import type { Lang } from './i18n'

export type PageKey = 'home' | 'platform' | 'hospitals' | 'doctors' | 'patients' | 'institutions' | 'roadmap' | 'contact'
export type SubPageKey = Exclude<PageKey, 'home'>

export const PAGES: PageKey[] = ['home', 'platform', 'hospitals', 'doctors', 'patients', 'institutions', 'roadmap', 'contact']
export const SUBPAGES: SubPageKey[] = ['platform', 'hospitals', 'doctors', 'patients', 'institutions', 'roadmap', 'contact']

const DIRS = dirs as Record<PageKey, Record<Lang, string>>

/** The URL path of a page in a language: Polish at the root, English under /en/. */
export function path(page: PageKey, lang: Lang): string {
  const d = DIRS[page][lang]
  if (lang === 'pl') return d ? `/${d}/` : '/'
  return d ? `/en/${d}/` : '/en/'
}

export function href(link: { page: PageKey; hash?: string }, lang: Lang): string {
  return path(link.page, lang) + (link.hash ?? '')
}

export function isPage(s: string | undefined): s is PageKey {
  return !!s && (PAGES as string[]).includes(s)
}
