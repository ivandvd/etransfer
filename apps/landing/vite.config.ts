import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { fileURLToPath } from 'node:url'
import dirs from './src/routes.json'

// One static HTML entry per page and language: Polish at the root, English
// under /en/. `appType: 'mpa'` keeps Vite from falling back to index.html.
const input: Record<string, string> = {}
for (const [page, langs] of Object.entries(dirs as Record<string, Record<string, string>>)) {
  for (const lang of ['pl', 'en'] as const) {
    const d = langs[lang]
    const dir = lang === 'pl' ? d : d ? `en/${d}` : 'en'
    input[`${lang}-${page}`] = fileURLToPath(new URL(`./${dir ? dir + '/' : ''}index.html`, import.meta.url))
  }
}

export default defineConfig({
  plugins: [react(), tailwindcss()],
  appType: 'mpa',
  build: {
    rollupOptions: { input },
  },
})
