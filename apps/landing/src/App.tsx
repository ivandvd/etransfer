import { useEffect, useState, type ReactNode } from 'react'
import { COPY, type Copy, type FeatureIcon, type ProofKey } from './copy'
import type { Lang } from './i18n'
import { useRun, type RunApi } from './engine/useRun'
import { INSTANCES, NODE_COUNT, REPLICAS } from './engine/study'
import { Figure } from './figure/Figure'
import { HeroFilm } from './figure/HeroFilm'
import { GlassPair, GlassRing } from './figure/GlassRing'

export function App({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  const run = useRun()
  useReveal()
  return (
    <div className="site" id="top">
      <Utility c={c} />
      <Header c={c} />
      <main>
        <Hero c={c} />
        <Intro c={c} />
        <Platform c={c} run={run} />
        <Strip />
        <Audiences c={c} />
        <Standards c={c} />
        <Band />
        <Features c={c} />
        <Strip />
        <Products c={c} />
        <Proofs c={c} run={run} />
        <Roadmap c={c} />
        <Cta c={c} />
      </main>
      <Footer c={c} />
    </div>
  )
}

/* ---------- small pieces ---------- */

/** Elements with .reveal rise in once when they enter the viewport. */
function useReveal() {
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

function Mark() {
  return (
    <svg className="mark" viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="13" y="2" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="2" y="13" width="9" height="9" rx="1.5" fill="currentColor" />
      <rect x="13.75" y="13.75" width="7.5" height="7.5" rx="1.2" fill="none" stroke="currentColor" strokeWidth="1.5" />
    </svg>
  )
}

function Arrow() {
  return (
    <svg className="arrow" viewBox="0 0 16 16" aria-hidden="true">
      <path d="M2 8h11M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

function Chevron() {
  return (
    <svg className="chevron" viewBox="0 0 16 16" aria-hidden="true">
      <path d="m4 6 4 4 4-4" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  )
}

type PillVariant = 'dark' | 'light' | 'outline' | 'outline-dark'

/** The pill button: the label rolls up on hover, as on the reference. */
function Pill({ href, label, variant = 'dark', arrow = false }: { href: string; label: string; variant?: PillVariant; arrow?: boolean }) {
  return (
    <a className={`pill pill-${variant}`} href={href}>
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

/* ---------- bars ---------- */

function Utility({ c }: { c: Copy }) {
  return (
    <div className="utility">
      <div className="wrap utility-row">
        <a className="utility-pill" href={c.utility.discoverHref}>
          {c.utility.discover}
          <Chevron />
        </a>
        <div className="utility-links">
          <a href={c.utility.helpHref}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M6.2 6.3a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.9.7-.9 1.3M8 11.4h.01" fill="none" stroke="currentColor" strokeWidth="1.3" strokeLinecap="round" />
            </svg>
            {c.utility.help}
          </a>
          <a href={c.utility.langHref} hrefLang={c.lang === 'pl' ? 'en' : 'pl'} title={c.utility.langTitle}>
            <svg viewBox="0 0 16 16" aria-hidden="true">
              <circle cx="8" cy="8" r="6.5" fill="none" stroke="currentColor" strokeWidth="1.3" />
              <path d="M1.5 8h13M8 1.5c2.2 2 2.2 11 0 13M8 1.5c-2.2 2-2.2 11 0 13" fill="none" stroke="currentColor" strokeWidth="1.3" />
            </svg>
            {c.utility.lang}
          </a>
        </div>
      </div>
    </div>
  )
}

function Header({ c }: { c: Copy }) {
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
        <a className="wordmark" href="#top" aria-label={c.brand.name}>
          <Mark />
          <span>{c.brand.wordmark}</span>
        </a>
        <nav className="nav" aria-label={c.nav.menu}>
          {c.nav.items.map((it) => (
            <a key={it.label} href={it.href} onClick={() => setOpen(false)}>
              {it.label}
            </a>
          ))}
        </nav>
        <div className="header-right">
          <Pill href={c.nav.ctaHref} label={c.nav.cta} variant={dark ? 'light' : 'dark'} />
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

/* ---------- sections ---------- */

function Hero({ c }: { c: Copy }) {
  return (
    <section className="hero">
      <div className="wrap hero-grid">
        <div className="hero-copy reveal">
          <h1>{c.hero.title}</h1>
          <p>{c.hero.lede}</p>
          <Pill href={c.hero.ctaHref} label={c.hero.cta} arrow />
        </div>
        <div className="hero-art">
          <GlassRing />
        </div>
      </div>
    </section>
  )
}

function Intro({ c }: { c: Copy }) {
  return (
    <section className="intro" id="intro">
      <div className="wrap">
        <h2 className="reveal">{c.intro.title}</h2>
        <div className="stats reveal">
          {c.intro.stats.map((s) => (
            <div key={s.label} className="stat">
              <div className="stat-value">{s.value}</div>
              <p>{s.label}</p>
            </div>
          ))}
        </div>
        <p className="intro-note">{c.intro.note}</p>
      </div>
    </section>
  )
}

function Platform({ c, run }: { c: Copy; run: RunApi }) {
  return (
    <section className="platform" id="platform" data-dark="">
      <div className="wrap platform-grid">
        <div className="platform-copy reveal">
          <h2>{c.platform.title}</h2>
          <p>{c.platform.lede}</p>
        </div>
        <div className="platform-list reveal">
          {c.platform.items.map((it) => (
            <div key={it.title} className="platform-item">
              <h3>{it.title}</h3>
              <p>{it.text}</p>
            </div>
          ))}
        </div>
        <div className="platform-diagram reveal">
          <Figure run={run} copy={c.figure} interactive />
          <Controls c={c} run={run} />
          <p className="platform-note">{c.platform.note}</p>
        </div>
      </div>
    </section>
  )
}

interface Action {
  label: string
  fire: () => void
  disabled?: boolean
}

/** What each proof does to the live diagram, from the current state. */
function proofActions(c: Copy, run: RunApi): Record<ProofKey, Action[]> {
  const items = Object.fromEntries(c.proofs.items.map((p) => [p.key, p.actions])) as Record<ProofKey, Record<string, string>>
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

function proofStatus(c: Copy, run: RunApi): { text: string; cls: string } {
  const f = c.figure
  const r = run.result
  const opened = r?.ok === true
  const rejected = r && r.ok ? r.rejected : r && r.ok === false && r.reason === 'missing' ? r.rejected : []
  if (run.revoked) return { text: f.statusB.deniedRevoked, cls: 'bad' }
  if (run.placement.missing.length) return { text: `${f.copies(run.placement.liveCopies, INSTANCES * REPLICAS)} · ${f.statusB.deniedMissing(run.placement.missing.length)}`, cls: 'bad' }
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

function Controls({ c, run }: { c: Copy; run: RunApi }) {
  const actions = proofActions(c, run)
  const status = proofStatus(c, run)
  const order: ProofKey[] = ['node', 'byte', 'offline', 'revoke']
  return (
    <div className="controls">
      <div className="controls-label">{c.platform.controls}</div>
      <div className="controls-row">
        {order.flatMap((k) =>
          actions[k].map((a) => (
            <button key={`${k}-${a.label}`} type="button" className="chip" onClick={a.fire} disabled={a.disabled}>
              {a.label}
            </button>
          )),
        )}
      </div>
      <div className={`controls-status ${status.cls}`}>{status.text}</div>
    </div>
  )
}

function Strip() {
  return <div className="strip" aria-hidden="true" />
}

function TabIcon({ k }: { k: number }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (k) {
    case 0:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M4 24V8l10-4 10 4v16M11 24v-6h6v6M14 11v6M11 14h6" {...common} />
        </svg>
      )
    case 1:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M8 4v8a6 6 0 0 0 12 0V4M14 18v3a4 4 0 0 0 8 0v-3" {...common} />
          <circle cx="22" cy="15" r="2.2" {...common} />
        </svg>
      )
    case 2:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="9" r="4.5" {...common} />
          <path d="M5 25c1-5 4.5-8 9-8s8 3 9 8" {...common} />
        </svg>
      )
    case 3:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <path d="M3 24h22M5 11h18M14 3l10 6H4l10-6ZM7 11v10M12 11v10M16 11v10M21 11v10" {...common} />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="6" cy="14" r="3" {...common} />
          <circle cx="22" cy="6" r="3" {...common} />
          <circle cx="22" cy="22" r="3" {...common} />
          <path d="m8.6 12.6 10.8-5.2M8.6 15.4l10.8 5.2" {...common} />
        </svg>
      )
  }
}

function Audiences({ c }: { c: Copy }) {
  const [i, setI] = useState(0)
  const t = c.audiences.tabs[i]
  return (
    <section className="audiences" id="audiences">
      <div className="wrap audiences-grid">
        <div className="reveal">
          <div className="eyebrow">{c.audiences.label}</div>
          <h2>{c.audiences.title}</h2>
          <p className="lede-strong">{c.audiences.lede}</p>
          <p className="muted">{c.audiences.body}</p>
        </div>
        <div className="reveal">
          <div className="tabs" role="tablist">
            {c.audiences.tabs.map((tab, k) => (
              <button key={tab.name} type="button" role="tab" aria-selected={k === i} className={k === i ? 'is-active' : ''} onClick={() => setI(k)}>
                <TabIcon k={k} />
                <span>{tab.name}</span>
              </button>
            ))}
          </div>
          <div className="panel" key={i}>
            <h3>{t.title}</h3>
            <p>{t.text}</p>
            <Pill href={t.href} label={t.cta} arrow />
          </div>
        </div>
      </div>
    </section>
  )
}

function Standards({ c }: { c: Copy }) {
  const items = [...c.standards.items, ...c.standards.items]
  return (
    <section className="standards" id="standards">
      <div className="wrap">
        <h3 className="eyebrow-strong">{c.standards.label}</h3>
      </div>
      <div className="marquee" aria-hidden="true">
        <div className="marquee-track">
          {items.map((s, k) => (
            <span key={k}>{s}</span>
          ))}
        </div>
      </div>
      <ul className="sr-only">
        {c.standards.items.map((s) => (
          <li key={s}>{s}</li>
        ))}
      </ul>
    </section>
  )
}

function Band() {
  return (
    <section className="band" aria-hidden="true">
      <div className="band-film">
        <HeroFilm />
      </div>
      <div className="band-stripes" />
    </section>
  )
}

function FeatureGlyph({ kind }: { kind: FeatureIcon }) {
  const common = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const }
  switch (kind) {
    case 'lock':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="9" y="17" width="22" height="17" rx="2" {...common} />
          <path d="M14 17v-5a6 6 0 0 1 12 0v5M20 24v4" {...common} />
        </svg>
      )
    case 'nodes':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="6" y="6" width="10" height="10" rx="1.5" {...common} />
          <rect x="24" y="6" width="10" height="10" rx="1.5" {...common} />
          <rect x="6" y="24" width="10" height="10" rx="1.5" {...common} />
          <rect x="24" y="24" width="10" height="10" rx="1.5" {...common} />
          <path d="M16 11h8M11 16v8M29 16v8M16 29h8" {...common} />
        </svg>
      )
    case 'key':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <circle cx="14" cy="20" r="7" {...common} />
          <path d="M21 20h13M30 20v5M34 20v4" {...common} />
        </svg>
      )
    default:
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true">
          <rect x="7" y="8" width="26" height="24" rx="2" {...common} />
          <path d="M12 15h16M12 20h16M12 25h10" {...common} />
        </svg>
      )
  }
}

function Features({ c }: { c: Copy }) {
  return (
    <section className="features" id="features">
      <div className="wrap">
        <div className="features-head reveal">
          <h2>{c.features.title}</h2>
          <p>{c.features.lede}</p>
        </div>
        <div className="features-row reveal">
          {c.features.items.map((f) => (
            <div key={f.title} className="feature">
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

function Products({ c }: { c: Copy }) {
  return (
    <section className="products" id="products" data-dark="">
      <div className="wrap">
        <div className="eyebrow reveal">{c.products.label}</div>
        <h2 className="reveal">{c.products.title}</h2>
        <div className="products-text reveal">
          {c.products.paragraphs.map((p) => (
            <p key={p}>{p}</p>
          ))}
        </div>
        <div className="cards reveal">
          {c.products.cards.map((card) => (
            <div key={card.title} className="card">
              <h3>{card.title}</h3>
              <p>{card.text}</p>
              <Pill href={card.href} label={c.products.cta} variant="outline" arrow />
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

function Proofs({ c, run }: { c: Copy; run: RunApi }) {
  const actions = proofActions(c, run)
  const fire = (key: ProofKey) => {
    const active = key === 'node' ? run.dead.length > 0 : key === 'byte' ? run.corrupt !== null : key === 'offline' ? run.aOffline : run.revoked
    if (!active) actions[key][0].fire()
    document.getElementById('platform')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <section className="proofs" id="proofs">
      <div className="wrap">
        <h2 className="reveal">{c.proofs.title}</h2>
        <div className="tabrow reveal">
          <div className="tabrow-tabs">
            {c.proofs.tabs.map((t, k) => (
              <a key={t.label} className={k === 0 ? 'is-active' : ''} href={t.href}>
                {t.label}
              </a>
            ))}
          </div>
          <a className="tabrow-more" href={c.proofs.moreHref}>
            {c.proofs.more}
            <Chevron />
          </a>
        </div>
        <div className="proof-cards reveal">
          {c.proofs.cards.map((card, k) => (
            <button key={card.key} type="button" className={`proof-card proof-card-${k}`} onClick={() => fire(card.key)}>
              <span className="proof-card-text">
                <b>{card.title}</b>
                <span>{card.text}</span>
              </span>
              <span className="round">
                <Arrow />
              </span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

function Roadmap({ c }: { c: Copy }) {
  return (
    <section className="roadmap" id="roadmap">
      <div className="wrap">
        <div className="eyebrow reveal">{c.roadmap.label}</div>
        <h2 className="reveal">{c.roadmap.title}</h2>
        <div className="features-row reveal">
          {c.roadmap.phases.map((p) => (
            <div key={p.name} className="feature">
              <span className="dur">{p.duration}</span>
              <h3>{p.name}</h3>
              <p>{p.text}</p>
            </div>
          ))}
        </div>
        <p className="outcome reveal">{c.roadmap.outcome}</p>
      </div>
    </section>
  )
}

function Cta({ c }: { c: Copy }) {
  return (
    <section className="cta">
      <div className="wrap cta-grid">
        <div className="reveal">
          <h2>{c.cta.title}</h2>
          <p>{c.cta.lede}</p>
          <Pill href={c.cta.href} label={c.cta.button} />
        </div>
        <div className="cta-art">
          <GlassPair />
        </div>
      </div>
    </section>
  )
}

function Footer({ c }: { c: Copy }) {
  return (
    <footer className="footer" id="kontakt" data-dark="">
      <div className="wrap">
        <div className="footer-top">
          <div>
            <a className="wordmark wordmark-big" href="#top" aria-label={c.brand.name}>
              <Mark />
              <span>{c.brand.wordmark}</span>
            </a>
            <p className="footer-about">{c.footer.about}</p>
          </div>
          <div className="footer-contact">
            <h3>{c.footer.contactTitle}</h3>
            <p>{c.footer.contactText}</p>
            <a className="footer-lang" href={c.utility.langHref} hrefLang={c.lang === 'pl' ? 'en' : 'pl'} title={c.utility.langTitle}>
              {c.utility.langTitle}
            </a>
          </div>
        </div>
        <div className="footer-cols">
          {c.footer.columns.map((col) => (
            <div key={col.title} className="footer-col">
              <h3>{col.title}</h3>
              {col.links.map((l) => (
                <a key={l.label} href={l.href}>
                  {l.label}
                </a>
              ))}
            </div>
          ))}
        </div>
      </div>
      <div className="footer-bar">
        <div className="wrap footer-bar-row">
          <span>{c.footer.legal}</span>
          <span>{c.footer.note}</span>
        </div>
      </div>
    </footer>
  )
}

export type { ReactNode }
