import { useEffect, useRef, useState } from 'react'
import type { Copy } from '../copy'
import { href } from '../routes'
import { useRun } from '../engine/useRun'
import { GlassPair } from '../figure/GlassRing'
import { GlassFlower } from '../flower/GlassFlower'
import { PlatformDiagram, usePlatformSection } from '../diagram/PlatformDiagram'
import { Arrow, Chevron, CtaSection, FeaturesSection, LinkPill, LivePanel, Marquee, Pill, Stats, Strip, TabIcon, Words, proofActions, proofActive } from '../ui'

export function Home({ c }: { c: Copy }) {
  const h = c.home
  const lang = c.lang
  const platformRef = useRef<HTMLElement>(null)
  usePlatformSection(platformRef)
  return (
    <>
      <section className="hero">
        <div className="wrap hero-grid">
          <div className="hero-copy reveal">
            <h1 data-words="armed">
              <Words text={h.hero.title} />
            </h1>
            <p>{h.hero.lede}</p>
            <LinkPill link={h.hero.cta} lang={lang} arrow />
          </div>
          <div className="hero-art">
            <GlassFlower />
          </div>
        </div>
      </section>

      <section className="intro" id="intro">
        <div className="wrap">
          <h2 className="reveal">{h.intro.title}</h2>
          <Stats items={h.intro.stats} />
          <p className="intro-note">{h.intro.note}</p>
        </div>
      </section>

      <section className="platform" id="platform" data-dark="" ref={platformRef}>
        <div className="wrap platform-grid">
          <div className="platform-copy">
            <h2 data-words="wait">
              <Words text={h.platform.title} />
            </h2>
            <p className="platform-intro">{h.platform.lede}</p>
            <div className="platform-cta platform-intro">
              <LinkPill link={h.platform.cta} lang={lang} variant="light" arrow />
            </div>
          </div>
          <div className="platform-layers">
            {h.platform.layers.map((l) => (
              <div key={l.key} className="platform-layer" data-layer={l.key}>
                <h3>{l.title}</h3>
                <p>{l.text}</p>
              </div>
            ))}
          </div>
          <div className="platform-figure">
            <PlatformDiagram callouts={h.platform.callouts} />
          </div>
        </div>
      </section>

      <Strip />

      <Audiences c={c} />

      <section className="standards" id="standards">
        <div className="wrap">
          <h3 className="eyebrow-strong">{h.standards.label}</h3>
        </div>
        <Marquee items={h.standards.items} />
        <ul className="sr-only">
          {h.standards.items.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ul>
      </section>

      <section className="band" aria-hidden="true">
        <div className="band-photo">
          <img src="/band-photo.jpg" alt="" loading="lazy" decoding="async" />
        </div>
        <div className="band-stripes" />
      </section>

      <FeaturesSection id="features" title={h.features.title} lede={h.features.lede} items={h.features.items} />

      <Strip />

      <section className="products" id="products" data-dark="" data-stage="">
        <div className="wrap">
          <div className="eyebrow" data-step="0">
            {h.products.label}
          </div>
          <h2 data-words="watch" data-step="120">
            <Words text={h.products.title} />
          </h2>
          <div className="products-text" data-step="240">
            {h.products.paragraphs.map((p) => (
              <p key={p}>{p}</p>
            ))}
          </div>
          <div className="cards">
            {h.products.cards.map((card, k) => (
              <div key={card.title} className="card" data-step={400 + k * 110}>
                <h3>{card.title}</h3>
                <p>{card.text}</p>
                <Pill href={href(card.link, lang)} label={h.products.cta} variant="outline" arrow />
              </div>
            ))}
          </div>
        </div>
      </section>

      <Proofs c={c} />

      <section className="roadmap" id="roadmap" data-stage="">
        <div className="wrap">
          <div className="eyebrow" data-step="0">
            {h.roadmap.label}
          </div>
          <h2 data-words="watch" data-step="120">
            <Words text={h.roadmap.title} />
          </h2>
          <div className="features-row">
            {h.roadmap.phases.map((p, k) => (
              <div key={p.name} className="feature" data-step={280 + k * 110}>
                <span className="dur">{p.duration}</span>
                <h3>{p.name}</h3>
                <p>{p.text}</p>
              </div>
            ))}
          </div>
          <p className="outcome" data-step={280 + h.roadmap.phases.length * 110}>
            {h.roadmap.outcome}
          </p>
          <div className="platform-cta" data-step={400 + h.roadmap.phases.length * 110}>
            <LinkPill link={h.roadmap.cta} lang={lang} variant="outline-dark" arrow />
          </div>
        </div>
      </section>

      <CtaSection title={h.cta.title} lede={h.cta.lede} button={h.cta.button} lang={lang} art={<GlassPair />} />
    </>
  )
}

const DARK_LINE = 0.8

/**
 * The audience tabs. The section is black while its top is still in the lower
 * fifth of the viewport and turns white once it scrolls past that line, as the
 * reference's does.
 */
function Audiences({ c }: { c: Copy }) {
  const a = c.home.audiences
  const [i, setI] = useState(0)
  const [dark, setDark] = useState(false)
  const ref = useRef<HTMLElement>(null)
  const t = a.tabs[i]
  useEffect(() => {
    const el = ref.current
    if (!el || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return
    let raf = 0
    const check = () => {
      raf = 0
      setDark(el.getBoundingClientRect().top > window.innerHeight * DARK_LINE)
    }
    const ask = () => {
      if (!raf) raf = requestAnimationFrame(check)
    }
    check()
    window.addEventListener('scroll', ask, { passive: true })
    window.addEventListener('resize', ask)
    return () => {
      window.removeEventListener('scroll', ask)
      window.removeEventListener('resize', ask)
      cancelAnimationFrame(raf)
    }
  }, [])
  return (
    <section className={`audiences${dark ? ' is-dark' : ''}`} id="audiences" ref={ref}>
      <div className="wrap audiences-grid">
        <div>
          <div className="eyebrow">{a.label}</div>
          <h2 data-words="watch">
            <Words text={a.title} />
          </h2>
          <p className="lede-strong">{a.lede}</p>
          <p className="muted">{a.body}</p>
        </div>
        <div>
          <div className="tabs" role="tablist">
            {a.tabs.map((tab, k) => (
              <button key={tab.name} type="button" role="tab" aria-selected={k === i} className={k === i ? 'is-active' : ''} onClick={() => setI(k)}>
                <TabIcon k={k} />
                <span>{tab.name}</span>
              </button>
            ))}
          </div>
          <div className="panel" key={i}>
            <h3>{t.title}</h3>
            <p>{t.text}</p>
            <LinkPill link={t.cta} lang={c.lang} arrow />
          </div>
        </div>
      </div>
    </section>
  )
}

function Proofs({ c }: { c: Copy }) {
  const p = c.home.proofs
  const run = useRun()
  const actions = proofActions(c, run)
  const fire = (key: (typeof p.cards)[number]['key']) => {
    if (!proofActive(run, key)) actions[key][0].fire()
    document.getElementById('live')?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }
  return (
    <section className="proofs" id="proofs" data-stage="">
      <div className="wrap">
        <h2 data-words="watch" data-step="0">
          <Words text={p.title} />
        </h2>
        <div className="tabrow" data-step="120">
          <div className="tabrow-tabs">
            {p.tabs.map((t, k) => (
              <a key={t.label} className={k === 0 ? 'is-active' : ''} href={href(t, c.lang)}>
                {t.label}
              </a>
            ))}
          </div>
          <a className="tabrow-more" href={href(p.more, c.lang)}>
            {p.more.label}
            <Chevron />
          </a>
        </div>
        <div className="proof-cards">
          {p.cards.map((card, k) => (
            <div key={card.key} className="proof-item" data-step={280 + k * 110}>
              <button type="button" className={`proof-card proof-card-${k}`} onClick={() => fire(card.key)}>
                <span className="proof-card-text">
                  <b>{card.title}</b>
                  <span>{card.text}</span>
                </span>
                <span className="round">
                  <Arrow />
                </span>
              </button>
            </div>
          ))}
        </div>
        <LivePanel c={c} run={run} title={p.live.title} note={p.live.note} />
      </div>
    </section>
  )
}
