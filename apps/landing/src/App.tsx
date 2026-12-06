import { useEffect, useRef, useState } from 'react'
import { COPY, type Copy, type Mark, type ProofCopy } from './copy'
import type { Lang } from './i18n'
import { useRun, type RunApi } from './engine/useRun'
import type { Phase } from './engine/phases'
import { INSTANCES, NODE_COUNT, REPLICAS } from './engine/study'
import { Figure } from './figure/Figure'
import { HeroFilm } from './figure/HeroFilm'

const STEP_PHASES: Phase[] = ['encrypt', 'digest', 'place', 'register', 'grant', 'open']

export function App({ lang }: { lang: Lang }) {
  const c = COPY[lang]
  const run = useRun()
  const [active, setActive] = useState<string | null>(null)
  const everActive = useRef(false)
  const stepsRef = useRef<HTMLDivElement>(null)
  const look = useLook()

  // The step (or proof) crossing the middle of the viewport drives the figure.
  useEffect(() => {
    const root = stepsRef.current
    if (!root) return
    const targets = Array.from(root.querySelectorAll<HTMLElement>('[data-step]'))
    const ids = targets.map((t) => t.dataset.step as string)
    const visible = new Set<string>()
    const io = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          const id = (e.target as HTMLElement).dataset.step as string
          if (e.isIntersecting) visible.add(id)
          else visible.delete(id)
        }
        setActive(ids.find((id) => visible.has(id)) ?? null)
      },
      { rootMargin: '-45% 0px -45% 0px', threshold: 0 },
    )
    targets.forEach((t) => io.observe(t))
    return () => io.disconnect()
  }, [])

  useEffect(() => {
    if (active === null) {
      if (everActive.current) run.goto('register')
      return
    }
    everActive.current = true
    run.goto(active.startsWith('p') ? 'open' : STEP_PHASES[Number(active.slice(1))])
  }, [active, run.goto])

  return (
    <div className="frame">
      <Masthead c={c} />
      <main>
        <section className="journey" id="how">
          <div className="hero">
            {look === 'film' ? (
              <div className="hero-film" aria-hidden="true">
                <HeroFilm />
              </div>
            ) : null}
            <h1>{c.hero.title}</h1>
            <p className="lede">{c.hero.lede}</p>
            <div className="actions">
              <a className="btn btn-primary" href="#steps">
                {c.hero.primary}
              </a>
              <a className="btn" href="#who">
                {c.hero.secondary}
              </a>
            </div>
          </div>
          <div className="stage">
            <div className="field" aria-hidden="true">
              <i />
              <i />
              <i />
            </div>
            <div className="stage-inner">
              <Figure run={run} copy={c.figure} interactive={active?.startsWith('p') ?? false} />
              <p className="fig-note">{c.hero.note}</p>
            </div>
          </div>
          <div className="steps" id="steps" ref={stepsRef}>
            <h2 className="steps-title">{c.journey.title}</h2>
            {c.journey.steps.map((s, i) => (
              <div key={i} className={`step${active === `s${i}` ? ' is-active' : ''}`} data-step={`s${i}`}>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
              </div>
            ))}
            <div className="proofs-head">
              <h2>{c.proofs.title}</h2>
              <p>{c.proofs.intro}</p>
            </div>
            {c.proofs.items.map((p, i) => (
              <Proof key={p.key} proof={p} run={run} c={c} id={`p${i}`} />
            ))}
          </div>
        </section>

        <section className="two" id="why">
          <div className="l">
            <h2>{c.why.title}</h2>
          </div>
          <div className="r prose">
            {c.why.paragraphs.map((p, i) => (
              <p key={i}>{p}</p>
            ))}
          </div>
        </section>

        <section className="two" id="who">
          <div className="l">
            <h2>{c.who.title}</h2>
            <p className="lede">{c.who.lede}</p>
          </div>
          <div className="r">
            <table className="who">
              <thead>
                <tr>
                  <th />
                  {c.who.columns.map((col, i) => (
                    <th key={col} scope="col">
                      <span className="full">{col}</span>
                      <span className="short" aria-hidden="true">
                        {c.who.columnsShort[i]}
                      </span>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {c.who.rows.map((row) => (
                  <tr key={row.actor}>
                    <td className="actor">
                      <b>{row.actor}</b>
                      <span>{row.note}</span>
                    </td>
                    {row.marks.map((m, i) => (
                      <td key={i}>
                        <MarkIcon m={m} label={c.who.legend[m]} />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="legend">
              {(['yes', 'partial', 'no'] as Mark[]).map((m) => (
                <span key={m}>
                  <MarkIcon m={m} />
                  {c.who.legend[m]}
                </span>
              ))}
            </div>
          </div>
        </section>

        <section className="two" id="standards">
          <div className="l">
            <h2>{c.standards.title}</h2>
            <p className="lede">{c.standards.lede}</p>
          </div>
          <div className="r">
            {c.standards.groups.map((g) => (
              <div key={g.heading} className="std">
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
        </section>

        <section className="two" id="roadmap">
          <div className="l">
            <h2>{c.roadmap.title}</h2>
            <p className="lede">{c.roadmap.lede}</p>
          </div>
          <div className="r">
            <div className="phases">
              {c.roadmap.phases.map((p) => (
                <div key={p.name} className="phase">
                  <b>{p.name}</b>
                  <span className="dur">{p.duration}</span>
                  <p>{p.text}</p>
                </div>
              ))}
            </div>
            <p className="outcome">{c.roadmap.outcome}</p>
          </div>
        </section>
      </main>
      <Footer c={c} lang={lang} />
    </div>
  )
}

/** The concept flag (?look=) set on <html> by main.tsx; read after mount so the prerendered page hydrates unchanged. */
function useLook() {
  const [look, setLook] = useState<string | null>(null)
  useEffect(() => {
    setLook(document.documentElement.dataset.look ?? null)
  }, [])
  return look
}

function BrandMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <rect x="2" y="2" width="9" height="9" fill="currentColor" />
      <rect x="13" y="2" width="9" height="9" fill="currentColor" />
      <rect x="2" y="13" width="9" height="9" fill="currentColor" />
      <rect x="13.5" y="13.5" width="8" height="8" fill="none" stroke="currentColor" />
    </svg>
  )
}

function Masthead({ c }: { c: Copy }) {
  return (
    <header className="masthead">
      <a className="brand" href="#top">
        <BrandMark />
        <b>{c.brand.name}</b>
        <span>{c.brand.tagline}</span>
      </a>
      <nav className="nav" aria-label={c.nav.how}>
        <a href="#steps">{c.nav.how}</a>
        <a href="#why">{c.nav.why}</a>
        <a href="#who">{c.nav.who}</a>
        <a href="#standards">{c.nav.standards}</a>
        <a href="#roadmap">{c.nav.roadmap}</a>
      </nav>
      <LangSwitch c={c} />
    </header>
  )
}

function LangSwitch({ c }: { c: Copy }) {
  return (
    <a className="lang" href={c.langSwitch.href} hrefLang={c.lang === 'pl' ? 'en' : 'pl'} title={c.langSwitch.title}>
      {c.langSwitch.label}
    </a>
  )
}

function Footer({ c, lang }: { c: Copy; lang: Lang }) {
  return (
    <footer className="footer" lang={lang}>
      <div>
        <div className="brand">
          <BrandMark />
          <b>{c.brand.name}</b>
          <span>{c.footer.status}</span>
        </div>
        <div className="row">
          <span>{c.footer.made}</span>
          <LangSwitch c={c} />
        </div>
      </div>
      <p>{c.footer.note}</p>
    </footer>
  )
}

function MarkIcon({ m, label }: { m: Mark; label?: string }) {
  const title = label ? <title>{label}</title> : null
  if (m === 'yes')
    return (
      <svg className="mark" viewBox="0 0 12 12" role={label ? 'img' : undefined} aria-hidden={label ? undefined : true}>
        {title}
        <circle cx="6" cy="6" r="5.5" fill="currentColor" />
      </svg>
    )
  if (m === 'partial')
    return (
      <svg className="mark" viewBox="0 0 12 12" role={label ? 'img' : undefined} aria-hidden={label ? undefined : true}>
        {title}
        <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" />
        <path d="M6 1a5 5 0 0 1 0 10z" fill="currentColor" />
      </svg>
    )
  return (
    <svg className="mark" viewBox="0 0 12 12" role={label ? 'img' : undefined} aria-hidden={label ? undefined : true}>
      {title}
      <circle cx="6" cy="6" r="5" fill="none" stroke="currentColor" />
    </svg>
  )
}

function Proof({ proof, run, c, id }: { proof: ProofCopy; run: RunApi; c: Copy; id: string }) {
  const f = c.figure
  const total = INSTANCES * REPLICAS
  const liveNodes = Array.from({ length: NODE_COUNT }, (_, n) => n).filter((n) => !run.dead.includes(n))
  const rejected = run.result && run.result.ok ? run.result.rejected : run.result && run.result.ok === false && run.result.reason === 'missing' ? run.result.rejected : []
  const opened = run.result?.ok === true

  let status = ''
  let cls = ''
  let actions: { label: string; onClick: () => void; disabled?: boolean }[] = []

  switch (proof.key) {
    case 'node': {
      status = f.copies(run.placement.liveCopies, total)
      if (run.lastRepair === 'blocked') status += ` · ${f.repairBlocked}`
      else if (run.lastRepair === 'nothing') status += ` · ${f.nothingToRepair}`
      if (run.placement.missing.length) {
        status += ` · ${f.statusB.deniedMissing(run.placement.missing.length)}`
        cls = 'bad'
      }
      actions = [
        { label: proof.actions.kill, onClick: () => run.toggleNode(liveNodes[liveNodes.length - 1]), disabled: liveNodes.length <= 1 },
        { label: proof.actions.repair, onClick: run.repair, disabled: run.dead.length === 0 },
        { label: proof.actions.restore, onClick: run.restoreNodes, disabled: run.dead.length === 0 && !run.repaired },
      ]
      break
    }
    case 'byte': {
      if (run.corrupt) {
        const r = rejected[0]
        status = r ? f.statusB.rejectedCopy(r.blob, r.node) : ''
        cls = 'bad'
        if (opened) status += ` · ${f.statusB.open}`
      } else if (opened) {
        status = f.statusB.open
        cls = 'ok'
      }
      actions = [
        { label: proof.actions.flip, onClick: () => run.flipByte(), disabled: run.corrupt !== null },
        { label: proof.actions.restore, onClick: run.restoreByte, disabled: run.corrupt === null },
      ]
      break
    }
    case 'offline': {
      if (run.aOffline) {
        status = opened ? f.statusB.openFromNodes : `${f.hospitalA} · ${f.statusA.offline}`
        cls = opened ? 'ok' : ''
      }
      actions = [{ label: run.aOffline ? proof.actions.on : proof.actions.off, onClick: run.toggleOffline }]
      break
    }
    case 'revoke': {
      if (run.revoked) {
        status = f.statusB.deniedRevoked
        cls = 'bad'
      } else if (opened) {
        status = f.statusB.open
        cls = 'ok'
      }
      actions = [{ label: run.revoked ? proof.actions.regrant : proof.actions.revoke, onClick: run.toggleRevoke, disabled: !run.study }]
      break
    }
  }

  return (
    <div className="proof" data-step={id}>
      <h3>{proof.title}</h3>
      <p>{proof.body}</p>
      <div className="actions">
        {actions.map((a) => (
          <button key={a.label} type="button" className="btn btn-sm" onClick={a.onClick} disabled={a.disabled}>
            {a.label}
          </button>
        ))}
      </div>
      <div className={`proof-status ${cls}`}>{status}</div>
    </div>
  )
}
