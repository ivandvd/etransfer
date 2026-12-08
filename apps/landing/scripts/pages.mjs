// Writes one HTML entry per page and language from a single template.
// Titles, descriptions and alternate links are filled in by prerender.mjs.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const dirs = JSON.parse(readFileSync(resolve(root, 'src/routes.json'), 'utf8'))

export function pageDir(page, lang) {
  const d = dirs[page][lang]
  if (lang === 'pl') return d
  return d ? `en/${d}` : 'en'
}

export function allPages() {
  const out = []
  for (const page of Object.keys(dirs)) for (const lang of ['pl', 'en']) out.push({ page, lang, dir: pageDir(page, lang) })
  return out
}

const template = (lang, page) => `<!doctype html>
<html lang="${lang}" data-page="${page}">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>%TITLE%</title>
    <noscript><style>[data-words] .word,[data-step]{opacity:1!important;filter:none!important;transform:none!important}</style></noscript>
    <meta name="description" content="%DESCRIPTION%" />
    <meta name="color-scheme" content="light" />
    <meta name="theme-color" content="#ffffff" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <!--head-->
  </head>
  <body>
    <div id="root"><!--app--></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
`

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  for (const { page, lang, dir } of allPages()) {
    const folder = dir ? resolve(root, dir) : root
    mkdirSync(folder, { recursive: true })
    writeFileSync(resolve(folder, 'index.html'), template(lang, page), 'utf8')
  }
  console.log(`wrote ${allPages().length} page entries`)
}
