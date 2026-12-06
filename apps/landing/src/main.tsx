import './styles.css'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { COPY } from './copy'
import { getLang } from './i18n'
import { isPage } from './routes'

const lang = getLang(document.documentElement.lang)
const pageAttr = document.documentElement.dataset.page
const page = isPage(pageAttr) ? pageAttr : 'home'
const root = document.getElementById('root')!
document.title = page === 'home' ? COPY[lang].home.title : COPY[lang].pages[page].title
const app = (
  <StrictMode>
    <App lang={lang} page={page} />
  </StrictMode>
)

// The built pages are prerendered; the dev server serves an empty root.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
