// Runs after `vite build` and `vite build --ssr`: renders every page in both
// languages into its static HTML and fills the title, description and the
// alternate-language links.
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { allPages, pageDir } from './pages.mjs'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const { render, meta } = await import(pathToFileURL(resolve(root, 'dist-ssr/entry-server.js')).href)

const urlOf = (page, lang) => {
  const d = pageDir(page, lang)
  return d ? `/${d}/` : '/'
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')

for (const { page, lang, dir } of allPages()) {
  const file = resolve(root, 'dist', dir, 'index.html')
  let html = readFileSync(file, 'utf8')
  for (const marker of ['<!--app-->', '%TITLE%', '%DESCRIPTION%', '<!--head-->']) {
    if (!html.includes(marker)) throw new Error(`${dir || '.'}/index.html: no ${marker} marker`)
  }
  const m = meta(lang, page)
  const head = [
    `<link rel="canonical" href="${urlOf(page, lang)}" />`,
    `<link rel="alternate" hreflang="pl" href="${urlOf(page, 'pl')}" />`,
    `<link rel="alternate" hreflang="en" href="${urlOf(page, 'en')}" />`,
    `<link rel="alternate" hreflang="x-default" href="${urlOf(page, 'pl')}" />`,
  ].join('\n    ')
  html = html
    .replace('%TITLE%', escapeAttr(m.title))
    .replace('%DESCRIPTION%', escapeAttr(m.description))
    .replace('<!--head-->', head)
    .replace('<!--app-->', render(lang, page))
  writeFileSync(file, html, 'utf8')
  console.log(`prerendered ${urlOf(page, lang)}`)
}
