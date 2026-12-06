export type Lang = 'pl' | 'en'

export const LANG_PATH: Record<Lang, string> = { pl: '/', en: '/en/' }

export function getLang(htmlLang: string | undefined): Lang {
  return htmlLang && htmlLang.toLowerCase().startsWith('en') ? 'en' : 'pl'
}
