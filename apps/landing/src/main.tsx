import './styles.css'
import { StrictMode } from 'react'
import { createRoot, hydrateRoot } from 'react-dom/client'
import { App } from './App'
import { getLang } from './i18n'

const lang = getLang(document.documentElement.lang)
const root = document.getElementById('root')!
const app = (
  <StrictMode>
    <App lang={lang} />
  </StrictMode>
)

// The built pages are prerendered; the dev server serves an empty root.
if (root.firstElementChild) hydrateRoot(root, app)
else createRoot(root).render(app)
