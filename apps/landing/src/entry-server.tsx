import { renderToString } from 'react-dom/server'
import { App } from './App'
import { COPY } from './copy'
import type { Lang } from './i18n'
import type { PageKey } from './routes'

export function render(lang: Lang, page: PageKey): string {
  return renderToString(<App lang={lang} page={page} />)
}

export function meta(lang: Lang, page: PageKey): { title: string; description: string } {
  const c = COPY[lang]
  if (page === 'home') return { title: c.home.title, description: c.home.description }
  return { title: c.pages[page].title, description: c.pages[page].description }
}
