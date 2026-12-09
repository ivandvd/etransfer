import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { Copy, Faq, Feature, FeatureIcon, Mark as MarkKind, PageLink, ProofKey, StandardsList, Stat, WhoTable } from './copy'
import { href, type PageKey } from './routes'
import type { Lang } from './i18n'
import type { RunApi } from './engine/useRun'
import { INSTANCES, NODE_COUNT, REPLICAS } from './engine/study'
import { LiveScene } from './scene/LiveScene'

/* ---------- behaviour ---------- */

/** Elements with .reveal rise in once when they enter the viewport. */
export function useReveal() {
  useEffect(() => {
    const els = Array.from(document.querySelectorAll<HTMLElement>('.reveal'))
    if (!els.length) return
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) {
            e.target.setAttribute('data-in', '')
            io.unobserve(e.target)
          }
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    )
    els.forEach((el) => io.observe(el))
    return () => io.disconnect()
  }, [])
}

/**
 * A section marked data-stage brings its data-step children in one after
 * another once its top passes a line 45% up from the bottom of the viewport
 * (the attribute's value sets another percentage). Each child's data-step is
 * its delay in milliseconds; headings marked data-words="stage" inside it
 * start their word reveal at the same moment. Reduced motion shows all at once.
 */
export function useStaged() {
  useEffect(() => {
    const sections = Array.from(document.querySelectorAll<HTMLElement>('[data-stage]'))
    if (!sections.length) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: number[] = []
    const observers: IntersectionObserver[] = []
    for (const section of sections) {
      const steps = Array.from(section.querySelectorAll<HTMLElement>('[data-step]'))
      const headings = Array.from(section.querySelectorAll<HTMLElement>('[data-words="stage"]'))
      if (reduce) {
        steps.forEach((el) => el.setAttribute('data-in', ''))
        headings.forEach((h) => h.setAttribute('data-words', 'in'))
        continue
      }
      const line = Number(section.dataset.stage) || 45
      const io = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return
          io.disconnect()
          headings.forEach((h) => h.setAttribute('data-words', 'in'))
          for (const el of steps) {
            timers.push(window.setTimeout(() => el.setAttribute('data-in', ''), Number(el.dataset.step) || 0))
          }
        },
        { rootMargin: `0px 0px -${line}% 0px` },
      )
      io.observe(section)
      observers.push(io)
    }
    return () => {
      observers.forEach((io) => io.disconnect())
      timers.forEach((t) => clearTimeout(t))
    }
  }, [])
}

/**
 * Headings marked data-words are prerendered with their words hidden and come
 * in word by word (see .word in the stylesheet): "armed" ones as soon as the
 * page runs, "watch" ones once they reach the lower third of the viewport,
 * "stage" and "wait" ones when their section says so. Reduced motion shows
 * them at once.
 */
export function useWordReveal() {
  useEffect(() => {
    const show = (el: Element) => el.setAttribute('data-words', 'in')
    const armed = Array.from(document.querySelectorAll('[data-words="armed"]'))
    const watched = Array.from(document.querySelectorAll('[data-words="watch"]'))
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      armed.forEach(show)
      watched.forEach(show)
      return
    }
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => armed.forEach(show))
    })
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue
          show(e.target)
          io.unobserve(e.target)
        }
      },
      { rootMargin: '0px 0px -30% 0px' },
    )
    watched.forEach((el) => io.observe(el))
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
      io.disconnect()
    }
  }, [])
}

/** A heading's text as word spans, each with its index for the reveal delay. */
export function Words({ text }: { text: string }) {
  let k = 0
  return (
    <>
      {text.split(/(\s+)/).map((part, i) => {
        if (!part) return null
        if (/^\s+$/.test(part)) return part
        const style = { '--i': k++ } as CSSProperties
        return (
          <span key={i} className="word" style={style}>
            {part}
          </span>
        )
      })}
    </>
  )
}

const STAT_STAGGER = 150
const ROLL_DURATION = 1200
const ROLL_DIGIT_STAGGER = 70

/**
 * Turns every digit of the element's text into a column of figures that rolls
 * down to the digit, like a counter wheel, and keeps the rest of the text.
 * Each column starts a full turn above its figure, so every digit moves, and
 * the columns set off a little apart. Once they have settled the plain text
 * comes back, so the hover gradient paints the figures as before.
 */
function roll(el: HTMLElement) {
  if (el.children.length) return
  const text = el.textContent || ''
  if (!/\d/.test(text)) return
  el.setAttribute('aria-label', text)
  el.textContent = ''
  const cols: HTMLElement[] = []
  for (const ch of text) {
    if (!/\d/.test(ch)) {
      el.appendChild(document.createTextNode(ch))
      continue
    }
    const box = document.createElement('span')
    box.className = 'roll'
    box.setAttribute('aria-hidden', 'true')
    const col = document.createElement('span')
    col.className = 'roll-col'
    const digit = Number(ch)
    for (let k = 0; k <= 10 + digit; k++) {
      const figure = document.createElement('span')
      figure.textContent = String(k % 10)
      col.appendChild(figure)
    }
    col.style.setProperty('--rows', String(10 + digit))
    box.appendChild(col)
    el.appendChild(box)
    cols.push(col)
  }
  requestAnimationFrame(() => {
    requestAnimationFrame(() => {
      cols.forEach((col, i) => {
        col.style.transitionDelay = `${i * ROLL_DIGIT_STAGGER}ms`
        col.classList.add('is-set')
      })
    })
  })
  window.setTimeout(() => {
    el.textContent = text
    el.removeAttribute('aria-label')
  }, ROLL_DURATION + cols.length * ROLL_DIGIT_STAGGER + 80)
}

/**
 * A row of figures. Each one rises in and draws its rule as it scrolls into
 * view, the ones arriving together staggered, and its digits roll down to
 * their figures. Without JS or with reduced motion they simply show.
 */
export function Stats({ items }: { items: Stat[] }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const stats = Array.from(root.querySelectorAll<HTMLElement>('.stat'))
    if (!stats.length || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    const timers: number[] = []
    const io = new IntersectionObserver(
      (entries) => {
        let batch = 0
        for (const e of entries) {
          if (!e.isIntersecting) continue
          const stat = e.target as HTMLElement
          io.unobserve(stat)
          timers.push(
            window.setTimeout(() => {
              stat.setAttribute('data-in', '')
              const value = stat.querySelector<HTMLElement>('.stat-value')
              if (value) roll(value)
            }, batch * STAT_STAGGER),
          )
          batch += 1
        }
      },
      { threshold: 0.6 },
    )
    root.setAttribute('data-armed', '')
    stats.forEach((s) => io.observe(s))
    return () => {
      io.disconnect()
      timers.forEach((t) => window.clearTimeout(t))
    }
  }, [])
  return (
    <div ref={ref} className="stats">
      {items.map((s) => (
        <div key={s.label} className="stat">
          <div className="stat-value">{s.value}</div>
          <p>{s.label}</p>
        </div>
      ))}
    </div>
  )
}

/* ---------- glyphs ---------- */

export function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="13" y="2" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="2" y="13" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="13.75" y="13.75" width="7.5" height="7.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

export function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

export function Chevron() {
  return (
    <svg className="chevron" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

const glyphCommon = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }

export function FeatureGlyph({ kind }: { kind: FeatureIcon }) {
  switch (kind) {
    case 'lock':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="9" y="17" width="22" height="17" rx="2" {...glyphCommon} />
          <path d="M14 17v-5a6 6 0 0 1 12 0v5M20 24v4" {...glyphCommon} />
        </svg>
      )
    case 'nodes':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="6" y="6" width="10" height="10" rx="1.5" {...glyphCommon} />
          <rect x="24" y="6" width="10" height="10" rx="1.5" {...glyphCommon} />
          <rect x="6" y="24" width="10" height="10" rx="1.5" {...glyphCommon} />
          <rect x="24" y="24" width="10" height="10" rx="1.5" {...glyphCommon} />
          <path d="M16 11h8M11 16v8M29 16v8M16 29h8" {...glyphCommon} />
        </svg>
      )
    case 'key':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="14" cy="20" r="7" {...glyphCommon} />
          <path d="M21 20h13M30 20v5M34 20v4" {...glyphCommon} />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="7" y="8" width="26" height="24" rx="2" {...glyphCommon} />
          <path d="M12 15h16M12 20h16M12 25h10" {...glyphCommon} />
        </svg>
      )
  }
}

export function TabIcon({ k }: { k: number }) {
  switch (k) {
    case 0:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M4 24V8l10-4 10 4v16M11 24v-6h6v6M14 11v6M11 14h6" {...glyphCommon} />
        </svg>
      )
    case 1:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M8 4v8a6 6 0 0 0 12 0V4M14 18v3a4 4 0 0 0 8 0v-3" {...glyphCommon} />
          <circle cx="22" cy="15" r="2.2" {...glyphCommon} />
        </svg>
      )
    case 2:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="9" r="4.5" {...glyphCommon} />
          <path d="M5 25c1-5 4.5-8 9-8s8 3 9 8" {...glyphCommon} />
        </svg>
      )
    case 3:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M3 24h22M5 11h18M14 3l10 6H4l10-6ZM7 11v10M12 11v10M16 11v10M21 11v10" {...glyphCommon} />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="6" cy="14" r="3" {...glyphCommon} />
          <circle cx="22" cy="6" r="3" {...glyphCommon} />
          <circle cx="22" cy="22" r="3" {...glyphCommon} />
          <path d="m8.6 12.6 10.8-5.2M8.6 15.4l10.8 5.2" {...glyphCommon} />
        </svg>
      )
  }
}

export function MarkIcon({ m, label }: { m: MarkKind; label?: string }) {
  const title = label ? <title>{label}</title> : null
  const a11y = { role: label ? 'img' : undefined, 'aria-hidden': label ? undefined : true }
  if (m === 'yes')
    return (
      <svg className="mark" viewBox="0 0 12 12" {...a11y}>
        {title}
        <circle cx="6" cy="6" r="5.5" fill="currentColor" />
      </svg>
    )
  if (m === 'partial')
    return (
      <svg className="mark" viewBox="0 0 12 12" {...a11y}>
        {title}
        <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" />
        <path d="M6 1a5 5 0 0 1 0 10z" fill="currentColor" />
      </svg>
    )
  return (
    <svg className="mark" viewBox="0 0 12 12" {...a11y}>
      {title}
      <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" />
    </svg>
  )
}

/* ---------- controls ---------- */

export type PillVariant = 'dark' | 'light' | 'outline' | 'outline-dark'

/** The pill button: the label rolls up on hover, as on the reference. */
export function Pill({ href: to, label, variant = 'dark', arrow = false }: { href: string; label: string; variant?: PillVariant; arrow?: boolean }) {
  return (
    <a className={`pill pill-${variant}`} href={to}>
      <span className="roll">
        <span className="roll-a">{label}</span>
        <span className="roll-b" aria-hidden="true">
          {label}
        </span>
      </span>
      {arrow ? <Arrow /> : null}
    </a>
  )
}

export function LinkPill({ link, lang, variant, arrow }: { link: PageLink; lang: Lang; variant?: PillVariant; arrow?: boolean }) {
  return <Pill href={href(link, lang)} label={link.label} variant={variant} arrow={arrow} />
}

/* ---------- bars ---------- */

const otherLang = (lang: Lang): Lang => (lang === 'pl' ? 'en' : 'pl')

export function Header({ c, page }: { c: Copy; page: PageKey }) {
  const lang = c.lang
  const [dark, setDark] = useState(false)
  const [open, setOpen] = useState(false)

  // The bar turns black while a dark section passes beneath it.
  useEffect(() => {
    const darks = Array.from(document.querySelectorAll<HTMLElement>('[data-dark]'))
    let raf = 0
    const check = () => {
      raf = 0
      const y = 89
      setDark(
        darks.some((s) => {
          const r = s.getBoundingClientRect()
          return r.top <= y && r.bottom > y
        }),
      )
    }
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', onScroll, { passive: true })
    window.addEventListener('resize', onScroll)
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', onScroll)
      cancelAnimationFrame(raf)
    }
  }, [])

  return (
    <header className={`header${dark ? ' is-dark' : ''}${open ? ' is-open' : ''}`}>
      <div className="wrap header-row">
        <a className="wordmark" href={href({ page: 'home' }, lang)} aria-label={c.brand.name}>
          <Mark />
          <span>{c.brand.wordmark}</span>
        </a>
        <nav className="nav" aria-label={c.nav.menu}>
          {c.nav.items.map((it) => (
            <a key={it.label} href={href(it, lang)} aria-current={it.page === page ? 'page' : undefined} onClick={() => setOpen(false)}>
              {it.label}
            </a>
          ))}
        </nav>
        <div className="header-right">
          <a className="lang" href={href({ page }, otherLang(lang))} hrefLang={otherLang(lang)} title={c.utility.langTitle}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M1.5 8h13M8 1.5c2.2 2 2.2 11 0 13M8 1.5c-2.2 2-2.2 11 0 13" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            {c.utility.langLabel}
          </a>
          <LinkPill link={c.nav.cta} lang={lang} variant={dark ? 'light' : 'dark'} />
          <button
            className="burger"
            type="button"
            aria-expanded={open}
            aria-label={open ? c.nav.close : c.nav.menu}
            onClick={() => setOpen((v) => !v)}
          >
            <span />
            <span />
            <span />
          </button>
        </div>
      </div>
    </header>
  )
}

export function Footer({ c, page }: { c: Copy; page: PageKey }) {
  const lang = c.lang
  const f = c.footer
  const products = { title: f.productsTitle, links: c.home.products.cards.map((card) => ({ ...card.link, label: card.title })) }
  const columns = [f.columns[0], f.columns[1], products, ...f.columns.slice(2)]
  return (
    <footer className="footer" id="kontakt" data-dark="">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <a className="wordmark wordmark-big" href={href({ page: 'home' }, lang)} aria-label={c.brand.name}>
              <Mark />
              <span>{c.brand.wordmark}</span>
            </a>
            <p className="footer-about">{f.about}</p>
          </div>
          <div className="footer-contact">
            <h3>{f.contactTitle}</h3>
            <a className="footer-link" href={href(f.contactLink, lang)}>
              {f.contactLink.label}
              <Arrow />
            </a>
            <a className="footer-link" href={href({ page }, otherLang(lang))} hrefLang={otherLang(lang)}>
              {c.utility.langTitle}
            </a>
          </div>
          <div className="footer-standards">
            <h3>{f.standardsTitle}</h3>
            <ul>
              {f.standards.map((s) => (
                <li key={s}>{s}</li>
              ))}
            </ul>
          </div>
        </div>
        <div className="footer-cols">
          {columns.map((col) => (
            <div key={col.title} className="footer-col">
              <h3>{col.title}</h3>
              {col.links.map((l) => (
                <a key={l.label} href={href(l, lang)}>
                  {l.label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="footer-bar">
        <div className="wrap footer-bar-row">
          <span>{f.legal}</span>
          <span>{f.note}</span>
        </div>
      </div>
    </footer>
  )
}

/* ---------- sections shared by pages ---------- */

/** The holographic strip drifts while on screen and holds still off screen. */
export function Strip() {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    const io = new IntersectionObserver(([e]) => el.toggleAttribute('data-offscreen', !e.isIntersecting))
    io.observe(el)
    return () => io.disconnect()
  }, [])
  return (
    <div className="strip" aria-hidden="true" ref={ref}>
      <img src="/holo-strip.webp" alt="" loading="lazy" decoding="async" />
    </div>
  )
}

const MARQUEE_SPEED = 25 // px per second; the reverse row runs 1.3 times faster
const MARQUEE_ROWS = 2

/**
 * Rows of items sliding in alternate directions, as the reference's logo rows
 * do. Row r holds every item whose index is r modulo the row count, repeated
 * until the row covers the viewport and then doubled, so the animation loops
 * by sliding half the strip. The rows pause on hover and while off screen.
 */
export function Marquee({ items }: { items: string[] }) {
  const ref = useRef<HTMLDivElement>(null)
  const [reps, setReps] = useState(2)
  useEffect(() => {
    const root = ref.current
    if (!root) return
    const fit = () => {
      const strips = Array.from(root.querySelectorAll<HTMLElement>('.marquee-strip'))
      let need = 1
      for (const strip of strips) {
        const set = strip.querySelector<HTMLElement>('.marquee-set')
        if (set) need = Math.max(need, Math.ceil(root.offsetWidth / Math.max(1, set.offsetWidth)))
      }
      strips.forEach((strip, r) => {
        const set = strip.querySelector<HTMLElement>('.marquee-set')
        const speed = r % 2 ? MARQUEE_SPEED * 1.3 : MARQUEE_SPEED
        strip.style.setProperty('--dur', `${(((set?.offsetWidth ?? 0) * need) / speed).toFixed(2)}s`)
      })
      setReps(need)
    }
    let live = true
    fit()
    // the web font arrives after the first measure
    document.fonts.ready.then(() => {
      if (live) fit()
    })
    const ro = new ResizeObserver(fit)
    ro.observe(root)
    const io = new IntersectionObserver(([e]) => root.toggleAttribute('data-paused', !e.isIntersecting))
    io.observe(root)
    return () => {
      live = false
      ro.disconnect()
      io.disconnect()
    }
  }, [])
  const rows = Array.from({ length: MARQUEE_ROWS }, (_, r) => items.filter((_, i) => i % MARQUEE_ROWS === r))
  return (
    <div className="marquee" aria-hidden="true" ref={ref}>
      {rows.map((own, r) => (
        <div key={r} className="marquee-row" data-reverse={r % 2 ? '' : undefined}>
          <div className="marquee-strip">
            {[0, 1].map((half) => (
              <div key={half} className="marquee-half">
                {Array.from({ length: reps }, (_, k) => (
                  <div key={k} className="marquee-set">
                    {own.map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  )
}

export function FeaturesSection({ id, title, lede, items }: { id?: string; title: string; lede: string; items: Feature[] }) {
  return (
    <section className="features" id={id} data-stage="">
      <div className="wrap">
        <div className="features-head">
          <h2 data-words="watch" data-step="0">
            <Words text={title} />
          </h2>
          <p data-step="120">{lede}</p>
        </div>
        <div className="features-row">
          {items.map((f, i) => (
            <div key={f.title} className="feature" data-step={280 + i * 110}>
              <FeatureGlyph kind={f.icon} />
              <h3>{f.title}</h3>
              <p>{f.text}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function WhoTableSection({ t }: { t: WhoTable }) {
  return (
    <section className="ptable" id="who">
      <div className="wrap">
        <h2 className="reveal">{t.title}</h2>
        <p className="lede reveal">{t.lede}</p>
        <div className="who-scroll reveal">
        <table className="who">
          <thead>
            <tr>
              <th />
              {t.columns.map((col, i) => (
                <th key={col} scope="col">
                  <span className="full">{col}</span>
                  <span className="short" aria-hidden="true">
                    {t.columnsShort[i]}
                  </span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {t.rows.map((row) => (
              <tr key={row.actor}>
                <td className="actor">
                  <b>{row.actor}</b>
                  <span>{row.note}</span>
                </td>
                {row.marks.map((m, i) => (
                  <td key={i}>
                    <MarkIcon m={m} label={t.legend[m]} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        </div>
        <div className="legend">
          {(['yes', 'partial', 'no'] as MarkKind[]).map((m) => (
            <span key={m}>
              <MarkIcon m={m} />
              {t.legend[m]}
            </span>
          ))}
        </div>
      </div>
    </section>
  )
}

export function StandardsSection({ s }: { s: StandardsList }) {
  return (
    <section className="pstd" id="standards" data-stage="">
      <div className="wrap">
        <h2 data-words="watch" data-step="0">
          <Words text={s.title} />
        </h2>
        <p className="lede" data-step="120">
          {s.lede}
        </p>
        <div className="std-groups">
          {s.groups.map((g, i) => (
            <div key={g.heading} className="std" data-step={280 + i * 110}>
              <h3>{g.heading}</h3>
              <dl>
                {g.items.map((it) => (
                  <div key={it.term} className="row">
                    <dt>{it.term}</dt>
                    <dd>{it.text}</dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

export function FaqSection({ title, items }: { title: string; items: Faq[] }) {
  return (
    <section className="faq" id="faq">
      <div className="wrap">
        <h2 className="reveal">{title}</h2>
        <div className="faq-list reveal">
          {items.map((it) => (
            <details key={it.q}>
              <summary>{it.q}</summary>
              <p>{it.a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  )
}

export function CtaSection({ title, lede, button, lang }: { title: string; lede: string; button: PageLink; lang: Lang }) {
  return (
    <section className="cta" data-stage="15">
      <div className="wrap">
        <div className="cta-text">
          <h2 data-words="stage" data-step="0">
            <Words text={title} />
          </h2>
          <p data-step="100">{lede}</p>
          <div className="cta-action" data-step="180">
            <LinkPill link={button} lang={lang} />
          </div>
        </div>
      </div>
    </section>
  )
}

/* ---------- the live mechanism and its controls ---------- */

export interface Action {
  label: string
  fire: () => void
  disabled?: boolean
}

/** What each proof does to the live diagram, from the current state. */
export function proofActions(c: Copy, run: RunApi): Record<ProofKey, Action[]> {
  const items = Object.fromEntries(c.proofItems.map((p) => [p.key, p.actions])) as Record<ProofKey, Record<string, string>>
  const live = Array.from({ length: NODE_COUNT }, (_, n) => n).filter((n) => !run.dead.includes(n))
  return {
    node: run.dead.length
      ? [
          { label: items.node.repair, fire: run.repair, disabled: run.repaired && run.lastRepair !== null },
          { label: items.node.restore, fire: run.restoreNodes },
        ]
      : [{ label: items.node.kill, fire: () => run.toggleNode(live[live.length - 1]) }],
    byte: run.corrupt ? [{ label: items.byte.restore, fire: run.restoreByte }] : [{ label: items.byte.flip, fire: () => run.flipByte() }],
    offline: [{ label: run.aOffline ? items.offline.on : items.offline.off, fire: run.toggleOffline }],
    revoke: [{ label: run.revoked ? items.revoke.regrant : items.revoke.revoke, fire: run.toggleRevoke, disabled: !run.study }],
  }
}

export function proofActive(run: RunApi, key: ProofKey): boolean {
  return key === 'node' ? run.dead.length > 0 : key === 'byte' ? run.corrupt !== null : key === 'offline' ? run.aOffline : run.revoked
}

export function proofStatus(c: Copy, run: RunApi): { text: string; cls: string } {
  const f = c.figure
  const r = run.result
  const opened = r?.ok === true
  const rejected = r && r.ok ? r.rejected : r && r.ok === false && r.reason === 'missing' ? r.rejected : []
  if (run.revoked) return { text: f.statusB.deniedRevoked, cls: 'bad' }
  if (run.placement.missing.length)
    return { text: `${f.copies(run.placement.liveCopies, INSTANCES * REPLICAS)} · ${f.statusB.deniedMissing(run.placement.missing.length)}`, cls: 'bad' }
  if (run.corrupt && rejected[0]) return { text: `${f.statusB.rejectedCopy(rejected[0].blob, rejected[0].node)}${opened ? ` · ${f.statusB.open}` : ''}`, cls: 'bad' }
  if (run.dead.length) {
    let text = f.copies(run.placement.liveCopies, INSTANCES * REPLICAS)
    if (run.lastRepair === 'blocked') text += ` · ${f.repairBlocked}`
    else if (run.lastRepair === 'nothing') text += ` · ${f.nothingToRepair}`
    if (opened) text += ` · ${f.statusB.open}`
    return { text, cls: opened ? 'ok' : '' }
  }
  if (run.aOffline) return { text: opened ? f.statusB.openFromNodes : `${f.hospitalA} · ${f.statusA.offline}`, cls: opened ? 'ok' : '' }
  if (opened) return { text: f.statusB.open, cls: 'ok' }
  return { text: '', cls: '' }
}

export function Controls({ c, run }: { c: Copy; run: RunApi }) {
  const actions = proofActions(c, run)
  const status = proofStatus(c, run)
  const order: ProofKey[] = ['node', 'byte', 'offline', 'revoke']
  return (
    <div className="controls">
      <div className="controls-label">{c.live.label}</div>
      <CrossFade id={order.flatMap((k) => actions[k].map((a) => a.label)).join('|')}>
        <div className="controls-row">
          {order.flatMap((k) =>
            actions[k].map((a) => (
              <button key={`${k}-${a.label}`} type="button" className="chip" onClick={a.fire} disabled={a.disabled}>
                {a.label}
              </button>
            )),
          )}
        </div>
      </CrossFade>
      <CrossFade id={status.text}>
        <div className={`controls-status ${status.cls}`}>{status.text}</div>
      </CrossFade>
    </div>
  )
}

/** The mechanism, its controls and the four proofs, on a dark panel. */
const STEP_ORDER = ['source', 'key', 'encrypt', 'digest', 'place', 'register', 'grant', 'retrieve', 'open'] as const
const PROOF_KEYS: ProofKey[] = ['node', 'byte', 'offline', 'revoke']

/** Shows its child; when the id changes, the old child fades out while the new one fades in. */
function CrossFade({ id, children }: { id: string; children: ReactNode }) {
  const [prev, setPrev] = useState<{ id: string; node: ReactNode } | null>(null)
  const shown = useRef<{ id: string; node: ReactNode }>({ id, node: children })
  // runs only when the id changes, so re-renders within the fade never cut it short
  useEffect(() => {
    const before = shown.current
    shown.current = { id, node: children }
    if (before.id === id) return
    setPrev(before)
    const timer = window.setTimeout(() => setPrev(null), 400)
    return () => clearTimeout(timer)
  }, [id]) // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <div className="xfade">
      {prev ? (
        <div key={prev.id} className="xfade-out" aria-hidden="true">
          {prev.node}
        </div>
      ) : null}
      <div key={id} className="xfade-in">
        {children}
      </div>
    </div>
  )
}

/** One line of story above the scene: the step in focus, or the proof that is on. */
function LiveCaption({ c, run }: { c: Copy; run: RunApi }) {
  const active = PROOF_KEYS.find((k) => proofActive(run, k))
  if (active) {
    const p = c.proofItems.find((x) => x.key === active)
    return (
      <div className="live-cap is-proof">
        <CrossFade id={`proof-${active}`}>
          <div className="live-cap-step">{c.figure.proofLabel}</div>
        </CrossFade>
        <CrossFade id={`proof-${active}`}>
          <div>
            <b>{p ? p.title : ''}</b>
            <p>{p ? p.body : ''}</p>
          </div>
        </CrossFade>
        <div className="live-cap-rail">
          {STEP_ORDER.map((s) => (
            <i key={s} className="is-on" />
          ))}
        </div>
      </div>
    )
  }
  const idx = Math.max(0, (STEP_ORDER as readonly string[]).indexOf(run.phase))
  const step = c.figure.steps[STEP_ORDER[idx]]
  return (
    <div className="live-cap">
      <CrossFade id={`step-${idx}`}>
        <div className="live-cap-step">
          {idx + 1}
          <span>/{STEP_ORDER.length}</span>
        </div>
      </CrossFade>
      <CrossFade id={`step-${idx}`}>
        <div>
          <b>{step.title}</b>
          <p>{step.text}</p>
        </div>
      </CrossFade>
      <div className="live-cap-rail">
        {STEP_ORDER.map((s, i) => (
          <i key={s} className={i <= idx ? 'is-on' : ''} />
        ))}
      </div>
    </div>
  )
}

export function LivePanel({ c, run, title, note }: { c: Copy; run: RunApi; title: string; note: string }) {
  return (
    <div className="live reveal" id="live">
      <LiveCaption c={c} run={run} />
      <div className="live-scene">
        <LiveScene run={run} copy={c.figure} interactive />
      </div>
      <div className="live-row">
        <div>
          <h3>{title}</h3>
          <Controls c={c} run={run} />
          <p className="live-note">{note}</p>
        </div>
        <div className="live-items">
          {c.proofItems.map((p) => (
            <div key={p.key} className="live-item">
              <b>{p.title}</b>
              <p>{p.body}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
