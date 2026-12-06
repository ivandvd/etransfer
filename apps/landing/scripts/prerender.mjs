// Runs after `vite build` and `vite build --ssr`: renders both language pages
// into their static HTML so the first paint carries the full text.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { render } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href)

const pages = [
  ['pl', 'dist/index.html'],
  ['en', 'dist/en/index.html'],
]

// Added here rather than in the source HTML: Vite would try to read "/en/" as an asset.
const alternates = [
  '<link rel="alternate" hreflang="pl" href="/" />',
  '<link rel="alternate" hreflang="en" href="/en/" />',
  '<link rel="alternate" hreflang="x-default" href="/" />',
].join('\n    ')

for (const [lang, file] of pages) {
  const path = resolve(root, file)
  const html = readFileSync(path, 'utf8')
  for (const marker of ['<!--app-->', '<!--alternates-->']) {
    if (!html.includes(marker)) throw new Error(`${file}: no ${marker} marker`)
  }
  writeFileSync(path, html.replace('<!--app-->', render(lang)).replace('<!--alternates-->', alternates), 'utf8')
  console.log(`prerendered ${file} (${lang})`)
}
