import { useEffect, useRef } from 'react'
import type { DiagramCallouts } from '../copy'
import { cluster, cone, cubeFaces, diamond, isoGrid, leader, plateOutline, ring, riser, sides, tile, type Plate, type Pt } from './geometry'

/*
 * The platform diagram: five glass plates stacked in isometric view, drawn
 * as one SVG in a 696 by 811 picture space. From the top: the users' plate
 * with clusters of cubes, the capsules plate, the data rails plate with its
 * lit tiles and light columns, the encryption and ledger plate, and the thick
 * base of storage nodes. Risers connect the lower plates; callouts sit around
 * the picture. Group ids are the handles the entrance, the hover highlight
 * and the pulses use.
 */

export const VIEW_W = 696
export const VIEW_H = 811

const PLATES: Record<'top' | 'usecase' | 'routing' | 'security' | 'base', Plate> = {
  top: { cx: 285.5, cy: 136.4, w: 162.7, t: 8.3 },
  usecase: { cx: 285.5, cy: 229.4, w: 183.6, t: 8.1 },
  routing: { cx: 285.5, cy: 333.1, w: 192, t: 8.3 },
  security: { cx: 285.5, cy: 454.5, w: 218.1, t: 9 },
  base: { cx: 287.6, cy: 584, w: 241.8, t: 79 },
}

const CUBE_W = 13.65
const TALL = 15.9
const TILE = 8.6
const FLAT = 4.2
const STEP = 36

/** Which layers' groups light up together, keyed like the text boxes. */
export const LAYER_GROUPS: Record<string, string[]> = {
  l1: ['layer-top', 'layer-top-cubes'],
  l2: ['layer-usecase', 'cubes-usecase', 'lights'],
  l3: ['layer-routing', 'lines-top'],
  l4: ['layer-security'],
  base: ['base', 'lines-bottom'],
}
const CUBE_GROUPS: Record<string, string> = { l1: 'layer-top-cubes', l2: 'cubes-usecase' }

/** Assembly order of the entrance: group id and delay in ms. */
const ASSEMBLY: [string, number][] = [
  ['layer-top', 0],
  ['layer-top-cubes', 120],
  ['layer-usecase', 240],
  ['cubes-usecase', 360],
  ['lights', 500],
  ['layer-routing', 540],
  ['lines-top', 720],
  ['layer-security', 780],
  ['lines-bottom', 960],
  ['base', 1000],
]
const LABELS_DELAY = 1250
const LABELS_STAGGER = 50
const ASSEMBLY_END = 2600
const PULSE_LENGTH = 16
const PULSE_FADE = 300

type Palette = { top: string; left: string; right: string }
const LAVENDER: Palette = { top: '#d6d6ff', left: 'url(#pd-cube-lav-l)', right: 'url(#pd-cube-lav-r)' }
const NAVY: Palette = { top: '#152271', left: 'url(#pd-cube-navy-l)', right: 'url(#pd-cube-navy-r)' }
const TEAL: Palette = { top: '#3eeee2', left: 'url(#pd-cube-teal-l)', right: 'url(#pd-cube-teal-r)' }
const BLUE: Palette = { top: '#5d6ffb', left: 'url(#pd-cube-blue-l)', right: 'url(#pd-cube-blue-r)' }

/** A cluster's cubes, back to front, with the tall one at the back. */
function Cluster({ cx, cy, heights, palette, tiles = LAVENDER }: { cx: number; cy: number; heights: [number, number, number, number]; palette: Palette; tiles?: Palette }) {
  const cubes = cluster(cx, cy, CUBE_W, heights)
  return (
    <g>
      {cubes.map((c, i) => {
        const f = cubeFaces(c)
        const p = i === 0 ? palette : tiles
        return (
          <g key={i} className="pd-cube" filter="url(#pd-cube-shadow)">
            <path d={f.left} fill={p.left} />
            <path d={f.right} fill={p.right} />
            <path d={f.top} fill={p.top} />
            <path d={f.rim} fill="none" stroke="url(#pd-cube-rim)" strokeWidth="1.3" opacity=".3" />
          </g>
        )
      })}
    </g>
  )
}

function GlassPlate({ p, soft, id }: { p: Plate; soft?: number; id: string }) {
  const s = sides(p)
  return (
    <g filter="url(#pd-plate)">
      <path d={s.left} fill="url(#pd-side)" />
      <path d={s.left} fill="url(#pd-side-glow)" fillOpacity=".5" />
      <path d={s.right} fill="url(#pd-side)" />
      <path d={s.right} fill="url(#pd-side-glow-r)" fillOpacity=".9" />
      <path id={id} d={diamond(p.cx, p.cy, p.w, soft)} fill="url(#pd-top)" fillOpacity=".5" stroke="url(#pd-stroke)" strokeWidth=".66" />
    </g>
  )
}

/** Points on a plate's surface at isometric grid steps (u right-forward, v left-forward). */
const at = (p: Plate, u: number, v: number): Pt => [p.cx + (u - v) * STEP, p.cy + (u + v) * (STEP / 2)]

// the three lit tiles on the data rails plate, and the clusters above them
const LIGHT_TILES: Pt[] = [
  [169.4, 333.1],
  [392.6, 353.1],
  [285.3, 351.3],
]
const USECASE_CLUSTERS: Pt[] = [
  [169.4, 227],
  [392.8, 227.1],
  [285.3, 265.5],
]
// risers: four lines fan from each lit tile down to sockets on the security
// plate, and twelve more run from the security plate down to the base
const SOCKETS: [number, number][][] = [
  [
    [-3, 1],
    [-2, 2],
    [-3, 0],
    [-1, 2],
  ],
  [
    [3, 0],
    [2, 1],
    [3, -1],
    [1, 1],
  ],
  [
    [0, 2],
    [1, 2],
    [0, 3],
    [-1, 3],
  ],
]
const TOP_RISERS: [Pt, Pt][] = LIGHT_TILES.flatMap((t, i) => SOCKETS[i].map(([u, v]) => [at(PLATES.security, u, v), t] as [Pt, Pt]))
const BASE_PAIRS: [number, number][] = [
  [-3, 1],
  [-2, 2],
  [-1, 2],
  [3, 0],
  [2, 1],
  [1, 1],
  [0, 2],
  [1, 2],
  [0, 3],
  [-3, 0],
  [3, -1],
  [-1, 3],
]
const BOTTOM_RISERS: [Pt, Pt][] = BASE_PAIRS.map(([u, v]) => [at(PLATES.base, u + 1, v + 1), at(PLATES.security, u, v)] as [Pt, Pt])

function Risers({ pairs, sockets }: { pairs: [Pt, Pt][]; sockets?: boolean }) {
  return (
    <>
      {pairs.map(([from, to], i) => (
        <g key={i}>
          <path className="pd-riser" d={riser(from, to, 0.3)} fill="none" stroke="url(#pd-line)" strokeWidth=".8" />
          {sockets ? <path d={ring(from[0], from[1], 5.2)} fill="#07071a" stroke="#aab5ff" strokeWidth=".8" /> : <path d={ring(from[0], from[1], 2.4)} fill="#c3cbff" opacity=".9" />}
        </g>
      ))}
    </>
  )
}

function Badge({ cx, cy, kind }: { cx: number; cy: number; kind: 'hashes' | 'validators' }) {
  const r = 40
  return (
    <g>
      <circle cx={cx} cy={cy} r={r} fill="url(#pd-top)" fillOpacity=".5" stroke="url(#pd-stroke)" strokeWidth=".66" filter="url(#pd-plate)" />
      {kind === 'hashes'
        ? isoGrid(cx, cy + 2, 3, 14).map(([x, y], i) => <path key={i} d={tile(x, y, 6)} fill={i % 2 ? '#8b9bfd' : '#d6d6ff'} opacity=".9" />)
        : cluster(cx, cy + 6, 9, [10, 5, 5, 3]).map((c, i) => {
            const f = cubeFaces(c)
            const p = i === 0 ? BLUE : LAVENDER
            return (
              <g key={i}>
                <path d={f.left} fill={p.left} />
                <path d={f.right} fill={p.right} />
                <path d={f.top} fill={p.top} />
              </g>
            )
          })}
    </g>
  )
}

function Callout({ id, text, x, y, anchor, from, to, run = 0, badge }: { id: string; text: string; x: number; y: number; anchor: 'start' | 'middle' | 'end'; from: Pt; to: Pt; run?: number; badge?: 'hashes' | 'validators' }) {
  return (
    <g id={id} className="pd-lens">
      {badge ? <Badge cx={x} cy={y - 58} kind={badge} /> : null}
      <text x={x} y={y} textAnchor={anchor} className="pd-label">
        {text.split(' · ').map((line, i) => (
          <tspan key={i} x={x} dy={i === 0 ? 0 : '1.2em'}>
            {line}
          </tspan>
        ))}
      </text>
      <path d={leader(from, to, run)} fill="none" stroke="url(#pd-line)" strokeWidth=".8" />
      <circle cx={to[0]} cy={to[1]} r="1.8" fill="#aab5ff" />
    </g>
  )
}

export function PlatformDiagram({ callouts }: { callouts: DiagramCallouts }) {
  const P = PLATES
  const securityDots = isoGrid(P.security.cx, P.security.cy, 10, STEP)
  const baseRings = isoGrid(P.base.cx, P.base.cy - 1, 10, STEP)
  const routingSquares = isoGrid(P.routing.cx, P.routing.cy, 8, 38)
  const lightTiles = LIGHT_TILES
  const usecaseClusters = USECASE_CLUSTERS
  return (
    <svg className="pd-svg" viewBox={`0 0 ${VIEW_W} ${VIEW_H}`} role="img" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="pd-top" cx="100%" cy="0%" r="110%">
          <stop offset="0" stopColor="#9f9ff4" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <linearGradient id="pd-stroke" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8697fd" />
          <stop offset=".42" stopColor="#f3f3ff" />
          <stop offset=".88" stopColor="#8e9cf4" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="pd-side" x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor="#8697fd" />
          <stop offset=".42" stopColor="#f3f3ff" />
          <stop offset=".88" stopColor="#8e9cf4" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <radialGradient id="pd-side-glow" cx="100%" cy="100%" r="120%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#9f9ff4" />
        </radialGradient>
        <radialGradient id="pd-side-glow-r" cx="0%" cy="100%" r="120%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#9f9ff4" />
        </radialGradient>
        <radialGradient id="pd-base-l" cx="100%" cy="100%" r="125%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#8b9bfd" />
        </radialGradient>
        <radialGradient id="pd-base-r" cx="0%" cy="100%" r="135%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#9f9ff4" />
        </radialGradient>
        <linearGradient id="pd-line" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#c9d0ff" />
        </linearGradient>
        <linearGradient id="pd-cone" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" stopOpacity=".85" />
          <stop offset=".72" stopColor="#fff" stopOpacity=".55" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </linearGradient>
        <linearGradient id="pd-dot" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#999" />
        </linearGradient>
        <linearGradient id="pd-ring" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#dfe3ff" />
        </linearGradient>
        <linearGradient id="pd-cube-rim" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="pd-cube-lav-l" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <linearGradient id="pd-cube-lav-r" x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <linearGradient id="pd-cube-navy-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#152271" />
          <stop offset="1" stopColor="#475ff2" />
        </linearGradient>
        <linearGradient id="pd-cube-navy-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#475ff2" />
          <stop offset="1" stopColor="#152271" />
        </linearGradient>
        <linearGradient id="pd-cube-teal-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#16c7c2" />
          <stop offset="1" stopColor="#5bf5f0" />
        </linearGradient>
        <linearGradient id="pd-cube-teal-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#5bf5f0" />
          <stop offset="1" stopColor="#16c7c2" />
        </linearGradient>
        <linearGradient id="pd-cube-blue-l" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#475ff2" />
          <stop offset="1" stopColor="#8da2ff" />
        </linearGradient>
        <linearGradient id="pd-cube-blue-r" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#8da2ff" />
          <stop offset="1" stopColor="#475ff2" />
        </linearGradient>
        <filter id="pd-plate" x="-12%" y="-25%" width="124%" height="160%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy=".6" stdDeviation="4.5" floodColor="#000" floodOpacity=".15" result="shadow" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="1.6" result="blur" />
          <feComposite in="blur" in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="inner" />
          <feFlood floodColor="#475ff2" floodOpacity=".7" />
          <feComposite in2="inner" operator="in" result="innerShadow" />
          <feMerge>
            <feMergeNode in="shadow" />
            <feMergeNode in="innerShadow" />
          </feMerge>
        </filter>
        <filter id="pd-base" x="-12%" y="-20%" width="124%" height="140%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="-13" stdDeviation="10" floodColor="#fff" floodOpacity=".15" result="glow" />
          <feGaussianBlur in="SourceAlpha" stdDeviation="2.4" result="blur" />
          <feComposite in="blur" in2="SourceAlpha" operator="arithmetic" k2="-1" k3="1" result="inner" />
          <feFlood floodColor="#475ff2" floodOpacity=".6" />
          <feComposite in2="inner" operator="in" result="innerShadow" />
          <feMerge>
            <feMergeNode in="glow" />
            <feMergeNode in="innerShadow" />
          </feMerge>
        </filter>
        <filter id="pd-base-side" x="-20%" y="-20%" width="140%" height="140%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="1.3" stdDeviation="11.5" floodColor="#fff" floodOpacity=".55" />
        </filter>
        <filter id="pd-cube-shadow" x="-30%" y="-30%" width="160%" height="180%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="2.6" stdDeviation="1.3" floodColor="#000" floodOpacity=".25" />
        </filter>
        <filter id="pd-glow" x="-20%" y="-40%" width="140%" height="180%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy=".8" stdDeviation="6.3" floodColor="#fff" floodOpacity=".15" />
        </filter>
        <filter id="pd-soft" x="-20%" y="-20%" width="140%" height="140%">
          <feGaussianBlur stdDeviation="1.3" />
        </filter>
        <filter id="pd-tile-glow" x="-100%" y="-200%" width="300%" height="500%" colorInterpolationFilters="sRGB">
          <feDropShadow dx="0" dy="0" stdDeviation="6" floodColor="#fff" floodOpacity=".9" />
        </filter>
      </defs>

      <g id="graphic">
        <g id="base">
          <g filter="url(#pd-base-side)">
            <path d={sides(P.base).left} fill="url(#pd-side)" />
            <path d={sides(P.base).left} fill="url(#pd-base-l)" fillOpacity=".95" />
            <path d={sides(P.base).right} fill="url(#pd-side)" />
            <path d={sides(P.base).right} fill="url(#pd-base-r)" fillOpacity=".95" />
          </g>
          <path d={diamond(P.base.cx, P.base.cy, P.base.w, 12)} fill="url(#pd-top)" fillOpacity=".5" stroke="url(#pd-stroke)" strokeWidth=".66" filter="url(#pd-base)" />
          <g id="dots" filter="url(#pd-glow)">
            {baseRings.map(([x, y], i) => (
              <path key={i} d={ring(x, y, 6.3)} fill="#fff" fillOpacity=".3" stroke="url(#pd-ring)" strokeWidth="1.3" opacity={0.35 + 0.65 * (((y - (P.base.cy - 1)) / (STEP * 4.5) + 1) / 2)} />
            ))}
          </g>
        </g>

        <g id="lines-bottom">
          <Risers pairs={BOTTOM_RISERS} sockets />
        </g>

        <g id="layer-security">
          <GlassPlate p={P.security} id="pd-face-security" soft={10} />
          <g filter="url(#pd-glow)">
            {securityDots.map(([x, y], i) => (
              <path key={i} d={ring(x, y, 6.3)} fill="url(#pd-dot)" fillOpacity=".11" />
            ))}
          </g>
        </g>

        <g id="lines-top">
          <Risers pairs={TOP_RISERS} sockets />
        </g>

        <g id="layer-routing">
          <GlassPlate p={P.routing} id="pd-face-routing" />
          <g opacity=".22">
            {routingSquares.map(([x, y], i) => (
              <path key={i} d={tile(x, y, 15)} fill="url(#pd-top)" fillOpacity=".9" />
            ))}
          </g>
          {lightTiles.map(([x, y], i) => (
            <path key={i} d={tile(x, y, CUBE_W)} fill="#fff" filter="url(#pd-tile-glow)" />
          ))}
        </g>

        <g id="lights">
          {lightTiles.map(([x, y], i) => (
            <path key={i} d={cone(x, y, CUBE_W, usecaseClusters[i][0], usecaseClusters[i][1] + 8, 41)} fill="url(#pd-cone)" opacity=".48" filter="url(#pd-soft)" />
          ))}
        </g>

        <Callout id="lens-pseudonym" text={callouts.pseudonym} x={14} y={262} anchor="start" from={[14, 270]} to={[125, 310]} run={60} />
        <Callout id="lens-rails" text={callouts.rails} x={8} y={512} anchor="start" from={[8, 520]} to={[92, 560]} run={48} />

        <g id="layer-usecase">
          <GlassPlate p={P.usecase} id="pd-face-usecase" />
        </g>

        <g id="cubes-usecase">
          {usecaseClusters.map(([x, y], i) => (
            <Cluster key={i} cx={x} cy={y} heights={[TILE, TILE, TILE, TILE]} palette={LAVENDER} />
          ))}
        </g>

        <g id="layer-top">
          <GlassPlate p={P.top} id="pd-face-top" />
        </g>

        <g id="layer-top-cubes">
          <Cluster cx={285.5} cy={88.3} heights={[TALL, TILE, TILE, FLAT]} palette={NAVY} />
          <Cluster cx={285.5} cy={171.6} heights={[TALL, TILE, TILE, FLAT]} palette={TEAL} />
          <Cluster cx={190.8} cy={136.6} heights={[TALL, TILE, TILE, FLAT]} palette={LAVENDER} />
          <Cluster cx={380.3} cy={136.6} heights={[TALL, TILE, TILE, FLAT]} palette={BLUE} />
        </g>

        <Callout id="lens-his" text={callouts.his} x={56} y={86} anchor="start" from={[56, 94]} to={[168, 140]} run={70} />
        <Callout id="lens-institutions" text={callouts.institutions} x={520} y={84} anchor="end" from={[520, 92]} to={[410, 140]} run={-60} />
        <Callout id="lens-users" text={callouts.users} x={272} y={24} anchor="middle" from={[290, 30]} to={[290, 60]} run={0} />
        <Callout id="lens-patients" text={callouts.patients} x={348} y={46} anchor="start" from={[350, 52]} to={[338, 88]} run={10} />
        <Callout id="lens-portal" text={callouts.portal} x={126} y={44} anchor="start" from={[128, 50]} to={[258, 150]} run={60} />
        <Callout id="lens-validators" text={callouts.validators} x={640} y={600} anchor="middle" from={[600, 532]} to={[500, 500]} run={-30} badge="validators" />
        <Callout id="lens-hashes" text={callouts.hashes} x={600} y={352} anchor="middle" from={[556, 290]} to={[476, 340]} run={-20} badge="hashes" />
      </g>
    </svg>
  )
}

/** The plate outlines the pulses hide behind, by lines group. */
const PULSE_COVERS: Record<'top' | 'bottom', Plate[]> = {
  top: [PLATES.routing],
  bottom: [PLATES.security, PLATES.routing],
}

/**
 * Drives the section: the scroll entrance (heading words, intro, text boxes,
 * then the diagram assembling plate by plate and its callouts), light pulses
 * along the risers while the diagram is on screen, and the hover highlight
 * between the text boxes and the plates. With reduced motion nothing is
 * hidden or animated; the highlight still works.
 */
export function usePlatformSection(section: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const root = section.current
    if (!root) return
    const svg = root.querySelector<SVGSVGElement>('svg.pd-svg')
    if (!svg) return
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const timers: number[] = []
    const later = (fn: () => void, ms: number) => timers.push(window.setTimeout(fn, ms))
    const boxes = Array.from(root.querySelectorAll<HTMLElement>('[data-layer]'))
    const observers: IntersectionObserver[] = []

    // hover: a text box lights its plates, a plate lights its text box
    let active: string | null = null
    let clearTimer = 0
    const reset = () => {
      svg.removeAttribute('data-hl')
      root.removeAttribute('data-dim')
      boxes.forEach((b) => b.removeAttribute('data-lit'))
      active = null
    }
    const popCubes = (key: string) => {
      if (reduced || !CUBE_GROUPS[key]) return
      svg.querySelectorAll<SVGGElement>(`#${CUBE_GROUPS[key]} .pd-cube`).forEach((cube, i) => {
        cube.style.animation = 'none'
        void cube.getBoundingClientRect()
        cube.style.animation = `pd-cube-in .5s cubic-bezier(.22,1,.36,1) ${i * 60}ms both`
      })
    }
    const highlight = (key: string, fromBox: HTMLElement | null) => {
      window.clearTimeout(clearTimer)
      if (active === key) return
      reset()
      active = key
      svg.setAttribute('data-hl', key)
      root.setAttribute('data-dim', '')
      boxes.forEach((b) => {
        if (b.dataset.layer === key && b !== fromBox) b.setAttribute('data-lit', '')
      })
      popCubes(key)
    }
    const release = () => {
      window.clearTimeout(clearTimer)
      clearTimer = window.setTimeout(reset, 120)
    }
    const cleanup = new AbortController()
    const signal = cleanup.signal
    boxes.forEach((box) => {
      const key = box.dataset.layer || ''
      if (!LAYER_GROUPS[key]) return
      box.addEventListener('mouseenter', () => highlight(key, box), { signal })
      box.addEventListener('mouseleave', release, { signal })
    })
    for (const key of Object.keys(LAYER_GROUPS)) {
      for (const id of LAYER_GROUPS[key]) {
        const group = svg.querySelector<SVGGElement>(`#${id}`)
        if (!group) continue
        group.addEventListener('mouseenter', () => highlight(key, null), { signal })
        group.addEventListener('mouseleave', release, { signal })
      }
    }

    if (reduced || !('IntersectionObserver' in window)) {
      return () => {
        cleanup.abort()
        window.clearTimeout(clearTimer)
      }
    }

    // pulses: a short bright dash travels each riser, in an overlay so the
    // diagram's filters never redraw
    const pulses: Animation[] = []
    const overlay = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
    overlay.setAttribute('class', 'pd-pulses')
    overlay.setAttribute('viewBox', `0 0 ${VIEW_W} ${VIEW_H}`)
    overlay.setAttribute('aria-hidden', 'true')
    let index = 0
    let clipCount = 0
    const frame = `M0 0h${VIEW_W}v${VIEW_H}h${-VIEW_W}Z`
    for (const name of ['top', 'bottom'] as const) {
      const lines = svg.querySelector<SVGGElement>(`#lines-${name}`)
      if (!lines) continue
      let target: SVGGElement = document.createElementNS('http://www.w3.org/2000/svg', 'g')
      overlay.appendChild(target)
      for (const plate of PULSE_COVERS[name]) {
        if (target.hasAttribute('clip-path')) {
          const inner = document.createElementNS('http://www.w3.org/2000/svg', 'g')
          target.appendChild(inner)
          target = inner
        }
        const id = `pd-pulse-clip-${(clipCount += 1)}`
        const clip = document.createElementNS('http://www.w3.org/2000/svg', 'clipPath')
        const shape = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        clip.setAttribute('id', id)
        shape.setAttribute('clip-rule', 'evenodd')
        shape.setAttribute('d', frame + plateOutline(plate))
        clip.appendChild(shape)
        overlay.appendChild(clip)
        target.setAttribute('clip-path', `url(#${id})`)
      }
      lines.querySelectorAll<SVGPathElement>('path.pd-riser').forEach((path) => {
        let length = 0
        try {
          length = path.getTotalLength()
        } catch {
          return
        }
        if (length < 20) return
        const startsAtTop = path.getPointAtLength(0).y <= path.getPointAtLength(length).y
        const pulse = document.createElementNS('http://www.w3.org/2000/svg', 'path')
        pulse.setAttribute('d', path.getAttribute('d') || '')
        pulse.setAttribute('class', 'pd-pulse')
        pulse.setAttribute('stroke-dasharray', `${PULSE_LENGTH} ${Math.ceil(length)}`)
        pulse.setAttribute('stroke-width', '1.2')
        target.appendChild(pulse)
        const total = length + PULSE_LENGTH
        const anim = pulse.animate(
          [{ strokeDashoffset: startsAtTop ? -total : 0 }, { strokeDashoffset: startsAtTop ? 0 : -total }],
          { duration: 2400 + (index % 5) * 320, delay: (index % 7) * 260, iterations: Infinity, easing: 'linear' },
        )
        anim.pause()
        pulses.push(anim)
        index += 1
      })
    }
    svg.parentNode?.insertBefore(overlay, svg.nextSibling)

    let stopTimer = 0
    let visible = false
    let assembled = false
    const setPulsing = (on: boolean) => {
      if (!pulses.length || svg.hasAttribute('data-pulsing') === on) return
      window.clearTimeout(stopTimer)
      if (on) {
        svg.setAttribute('data-pulsing', '')
        pulses.forEach((p) => p.play())
      } else {
        svg.removeAttribute('data-pulsing')
        stopTimer = window.setTimeout(() => pulses.forEach((p) => p.pause()), PULSE_FADE)
      }
    }
    const onScreen = new IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting
      setPulsing(visible && assembled)
    })
    onScreen.observe(svg)
    observers.push(onScreen)

    // the entrance: hidden until the section's top passes the middle of the viewport
    root.setAttribute('data-armed', '')
    svg.setAttribute('data-staging', '')
    const entrance = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return
        entrance.disconnect()
        root.querySelectorAll<HTMLElement>('[data-words]').forEach((h) => h.setAttribute('data-words', 'in'))
        root.querySelectorAll<HTMLElement>('.platform-intro').forEach((el) => later(() => el.setAttribute('data-in', ''), 120))
        boxes.forEach((box, i) => {
          later(() => box.setAttribute('data-in', ''), 180 + i * 110)
          later(() => box.setAttribute('data-settled', ''), 180 + i * 110 + 800)
        })
        root.querySelectorAll<HTMLElement>('.platform-figure').forEach((el) => later(() => el.setAttribute('data-in', ''), 0))
        for (const [id, delay] of ASSEMBLY) {
          const group = svg.querySelector(`#${id}`)
          if (group) later(() => group.setAttribute('data-in', ''), delay)
        }
        svg.querySelectorAll('#graphic > g.pd-lens').forEach((group, i) => later(() => group.setAttribute('data-in', ''), LABELS_DELAY + i * LABELS_STAGGER))
        later(() => {
          svg.removeAttribute('data-staging')
          assembled = true
          setPulsing(visible)
        }, ASSEMBLY_END)
      },
      { threshold: 0, rootMargin: '0px 0px -55% 0px' },
    )
    entrance.observe(root)
    observers.push(entrance)

    return () => {
      cleanup.abort()
      window.clearTimeout(clearTimer)
      window.clearTimeout(stopTimer)
      timers.forEach((t) => window.clearTimeout(t))
      observers.forEach((o) => o.disconnect())
      pulses.forEach((p) => p.cancel())
      overlay.remove()
    }
  }, [section])
}

export const PLATFORM_PLATES = PLATES
export const diagramHelpers = { diamond, sides, cubeFaces, plateOutline, useRef }
