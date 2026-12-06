import type { Copy, HeroArt } from '../copy'
import type { SubPageKey } from '../routes'
import { useRun } from '../engine/useRun'
import { HeroFilm } from '../figure/HeroFilm'
import { GlassPair } from '../figure/GlassRing'
import { GlassFlower } from '../flower/GlassFlower'
import { CtaSection, FaqSection, FeaturesSection, LinkPill, LivePanel, StandardsSection, WhoTableSection } from '../ui'

function Art({ kind }: { kind: HeroArt }) {
  if (kind === 'bloom') return <GlassFlower />
  if (kind === 'film')
    return (
      <div className="art-film" aria-hidden="true">
        <HeroFilm />
      </div>
    )
  return (
    <div className="art-pair">
      <GlassPair />
    </div>
  )
}

function Live({ c, title, note }: { c: Copy; title: string; note: string }) {
  const run = useRun()
  return (
    <section className="proofs" id="proofs">
      <div className="wrap">
        <h2 className="reveal">{title}</h2>
        <LivePanel c={c} run={run} title={c.live.label} note={note} />
      </div>
    </section>
  )
}

/** One template for every page but the home: the reference's rhythm with our blocks. */
export function SubPage({ c, page }: { c: Copy; page: SubPageKey }) {
  const p = c.pages[page]
  const lang = c.lang
  return (
    <>
      <section className="phero">
        <div className="wrap phero-grid">
          <div className="reveal">
            <div className="eyebrow">{p.hero.eyebrow}</div>
            <h1>{p.hero.title}</h1>
            <p>{p.hero.lede}</p>
            <LinkPill link={p.hero.cta} lang={lang} arrow />
          </div>
          <div className="phero-art">
            <Art kind={p.hero.art} />
          </div>
        </div>
      </section>

      <section className="intro" id="intro">
        <div className="wrap">
          <h2 className="reveal">{p.statement.title}</h2>
          <p className="intro-text reveal">{p.statement.text}</p>
          {p.statement.stats ? (
            <div className="stats reveal">
              {p.statement.stats.map((s) => (
                <div key={s.label} className="stat">
                  <div className="stat-value">{s.value}</div>
                  <p>{s.label}</p>
                </div>
              ))}
            </div>
          ) : null}
          {p.statement.note ? <p className="intro-note">{p.statement.note}</p> : null}
        </div>
      </section>

      {p.features ? <FeaturesSection id="features" title={p.features.title} lede={p.features.lede} items={p.features.items} /> : null}

      {p.list ? (
        <section className="plist" id="steps">
          <div className="wrap">
            <h2 className="reveal">{p.list.title}</h2>
            <div className="hairlist reveal">
              {p.list.items.map((it) => (
                <div key={it.title} className="hairlist-item">
                  <h3>{it.title}</h3>
                  <p>{it.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {p.dark ? (
        <section className="products" id="details" data-dark="">
          <div className="wrap">
            <div className="eyebrow reveal">{p.dark.label}</div>
            <h2 className="reveal">{p.dark.title}</h2>
            <div className="products-text reveal">
              <p>{p.dark.text}</p>
            </div>
            <div className="cards reveal">
              {p.dark.cards.map((card) => (
                <div key={card.title} className="card">
                  <h3>{card.title}</h3>
                  <p>{card.text}</p>
                </div>
              ))}
            </div>
          </div>
        </section>
      ) : null}

      {p.table ? <WhoTableSection t={p.table} /> : null}
      {p.standards ? <StandardsSection s={p.standards} /> : null}
      {p.live ? <Live c={c} title={p.live.title} note={p.live.note} /> : null}

      <FaqSection title={p.faq.title} items={p.faq.items} />

      <CtaSection title={p.cta.title} lede={p.cta.lede} button={p.cta.button} lang={lang} art={<GlassPair />} />
    </>
  )
}
