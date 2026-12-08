import { COPY } from './copy'
import type { Lang } from './i18n'
import type { PageKey } from './routes'
import { Home } from './pages/Home'
import { SubPage } from './pages/SubPage'
import { Rehearsal } from './Rehearsal'
import { Footer, Header, Utility, useReveal, useStaged, useWordReveal } from './ui'

export function App({ lang, page }: { lang: Lang; page: PageKey }) {
  const c = COPY[lang]
  useReveal()
  useWordReveal()
  useStaged()
  return (
    <div className="site" id="top">
      <Utility c={c} page={page} />
      <Header c={c} page={page} />
      <main>{page === 'home' ? <Home c={c} /> : <SubPage c={c} page={page} />}</main>
      <Footer c={c} page={page} />
      <Rehearsal c={c} />
    </div>
  )
}
