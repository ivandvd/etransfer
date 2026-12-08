import { useEffect, useState } from 'react'
import type { Copy } from './copy'
import { PlatformDiagram } from './diagram/PlatformDiagram'
import { GlassPair } from './figure/GlassRing'
import { Arrow, Stats } from './ui'

const AFTER_LOAD = 1500
const FRAMES_PER_PIECE = 6
const PIECES = 9

/**
 * One of each kind of picture the page draws, each at the width it has on the
 * page, shown unseen (fixed over the viewport at 1.2% opacity) one after
 * another for a few frames each, shortly after load. The graphics driver
 * builds a program the first time it draws a new kind of picture (a blurred
 * word, a gradient card, an SVG shadow at a given scale, a lifted card, the
 * diagram's groups half faded in) and holds the screen for up to a few hundred
 * milliseconds each time; this way the programs are built while the hero is
 * at rest rather than while the visitor scrolls.
 */
export function Rehearsal({ c }: { c: Copy }) {
  const [piece, setPiece] = useState(-1)
  useEffect(() => {
    let raf = 0
    let frames = 0
    let k = 0
    const timer = window.setTimeout(() => {
      setPiece(0)
      const tick = () => {
        if (++frames % FRAMES_PER_PIECE === 0) {
          k++
          setPiece(k < PIECES ? k : -1)
          if (k >= PIECES) return
        }
        raf = requestAnimationFrame(tick)
      }
      raf = requestAnimationFrame(tick)
    }, AFTER_LOAD)
    return () => {
      clearTimeout(timer)
      cancelAnimationFrame(raf)
    }
  }, [])
  if (piece < 0) return null
  const h = c.home
  const word = h.hero.title.split(' ')[0]
  return (
    <div className="rehearsal" aria-hidden="true">
      {piece === 0 && (
        <div className="rh-diagram">
          <PlatformDiagram callouts={h.platform.callouts} />
          <svg viewBox="0 0 696 40" width="100%">
            <path className="pd-pulse" d="M8 20 H688" strokeWidth="2" strokeDasharray="16 10" style={{ opacity: 1 }} />
          </svg>
        </div>
      )}
      {piece === 1 && (
        <div className="rh-diagram rh-diagram-mid">
          <PlatformDiagram callouts={h.platform.callouts} />
        </div>
      )}
      {piece === 2 && (
        <svg className="rh-live" viewBox="0 0 1200 160">
          <defs>
            <radialGradient id="rh-top" cx="100%" cy="0%" r="110%">
              <stop offset="0" stopColor="#9f9ff4" />
              <stop offset="1" stopColor="#fff" />
            </radialGradient>
            <linearGradient id="rh-stroke" x1="0" y1="1" x2="1" y2="0">
              <stop offset="0" stopColor="#8697fd" />
              <stop offset=".42" stopColor="#f3f3ff" />
              <stop offset=".88" stopColor="#8e9cf4" />
              <stop offset="1" stopColor="#fff" />
            </linearGradient>
            <linearGradient id="rh-cube" x1="0" y1="0" x2=".7" y2="1">
              <stop offset="0" stopColor="#8b9bfd" />
              <stop offset="1" stopColor="#d6d6ff" />
            </linearGradient>
            <filter id="rh-plate-shadow" x="-12%" y="-25%" width="124%" height="160%" colorInterpolationFilters="sRGB">
              <feDropShadow dx="0" dy=".6" stdDeviation="4" floodColor="#000" floodOpacity=".2" result="shadow" />
              <feGaussianBlur in="SourceAlpha" stdDeviation="1.4" result="blur" />
              <feComposite in="blur" in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="inner" />
              <feFlood floodColor="#475ff2" floodOpacity=".7" />
              <feComposite in2="inner" operator="in" result="innerShadow" />
              <feMerge>
                <feMergeNode in="shadow" />
                <feMergeNode in="innerShadow" />
              </feMerge>
            </filter>
          </defs>
          <g filter="url(#rh-plate-shadow)">
            <path d="M300 20 L540 80 L300 140 L60 80 Z" fill="url(#rh-top)" fillOpacity=".5" stroke="url(#rh-stroke)" strokeWidth=".66" />
          </g>
          <circle cx="760" cy="80" r="26" fill="url(#rh-top)" fillOpacity=".5" stroke="url(#rh-stroke)" strokeWidth=".66" filter="url(#rh-plate-shadow)" />
          <path d="M900 60 L960 90 L960 140 L900 110 Z" fill="url(#rh-cube)" />
          <path d="M960 90 L1020 60 L1020 110 L960 140 Z" fill="#d6d6ff" />
        </svg>
      )}
      {piece === 3 && (
        <p className="rh-words" data-words="rehearsal">
          {[10, 7, 4, 1].map((b) => (
            <span key={b} className="word" style={{ opacity: 1, filter: `blur(${b}px)` }}>
              {word}{' '}
            </span>
          ))}
        </p>
      )}
      {piece === 4 && (
        <div className="rh-stats">
          <Stats items={[h.intro.stats[0]]} />
        </div>
      )}
      {piece === 5 && (
        <div className="feature rh-feature">
          <h3>{h.features.items[0].title}</h3>
          <p>{h.features.items[0].text}</p>
        </div>
      )}
      {piece === 6 && (
        <div className="card rh-card">
          <h3>{h.products.cards[0].title}</h3>
          <p>{h.products.cards[0].text}</p>
        </div>
      )}
      {piece === 7 && (
        <div className="rh-proofs">
          {[0, 1, 2].map((k) => (
            <div key={k} className={`proof-card proof-card-${k}`} style={k === 0 ? { willChange: 'transform', transform: 'translateY(-4px)' } : undefined}>
              <span className="proof-card-text">
                <b>{h.proofs.cards[k].title}</b>
              </span>
              <span className="round">
                <Arrow />
              </span>
            </div>
          ))}
        </div>
      )}
      {piece === 8 && (
        <div className="cta-art rh-pair">
          <GlassPair />
        </div>
      )}
    </div>
  )
}
