import { cubeFaces, isoGrid, ring } from '../diagram/geometry'

/*
 * The band's picture: encrypted fragments drift in from the left and settle
 * into a study on the right, where they turn clear. Drawn in the platform
 * diagram's glass, animated by CSS alone, so it costs nothing to run.
 */

const W = 1000
const H = 320
const STUDY: [number, number] = [790, 168]
const TRAVELLERS = 22

function studySlot(i: number): [number, number] {
  const u = (i % 4) - 1.5
  const v = Math.floor(i / 4) - 1
  return [STUDY[0] + (u - v) * 26, STUDY[1] + (u + v) * 13]
}

// a fixed, spread-out set of journeys: start somewhere on the left, end on a study place
function seeded(n: number) {
  let t = n * 2654435761
  return () => {
    t = (t ^ (t << 13)) >>> 0
    t = (t ^ (t >>> 17)) >>> 0
    t = (t ^ (t << 5)) >>> 0
    return (t >>> 0) / 4294967296
  }
}
const rnd = seeded(7)
const JOURNEYS = Array.from({ length: TRAVELLERS }, (_, k) => {
  const [x1, y1] = studySlot(k % 12)
  return {
    x0: 40 + rnd() * 420,
    y0: 40 + rnd() * 240,
    x1,
    y1,
    dur: 9 + rnd() * 8,
    delay: -rnd() * 17,
    size: 7 + rnd() * 4,
  }
})

export function BandFlow({ fit = 'slice' }: { fit?: 'slice' | 'meet' }) {
  const dots = isoGrid(520, 170, 14, 40)
  return (
    <svg className="bf" viewBox={`0 0 ${W} ${H}`} preserveAspectRatio={`xMidYMid ${fit}`} aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id="bf-cube-l" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <linearGradient id="bf-cube-r" x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <radialGradient id="bf-light" cx="80%" cy="50%" r="55%">
          <stop offset="0" stopColor="#14e7e8" stopOpacity=".22" />
          <stop offset="1" stopColor="#14e7e8" stopOpacity="0" />
        </radialGradient>
        <radialGradient id="bf-fade" cx="50%" cy="50%" r="60%">
          <stop offset="0" stopColor="#fff" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
        </radialGradient>
        <mask id="bf-mask">
          <rect width={W} height={H} fill="url(#bf-fade)" />
        </mask>
      </defs>
      <rect width={W} height={H} fill="url(#bf-light)" />
      <g mask="url(#bf-mask)" opacity=".35">
        {dots.map(([x, y], i) => (
          <path key={i} d={ring(x, y, 4)} fill="none" stroke="#8b9bfd" strokeWidth=".6" />
        ))}
      </g>
      {/* the study, assembled: twelve clear fragments */}
      <g className="bf-study">
        {Array.from({ length: 12 }, (_, i) => {
          const [x, y] = studySlot(i)
          const f = cubeFaces({ x, y, w: 12, s: 8 })
          return (
            <g key={i} className="bf-settled" style={{ animationDelay: `${(i % 4) * 0.4 + Math.floor(i / 4) * 0.6}s` }}>
              <path d={f.left} fill="#2fc9c6" />
              <path d={f.right} fill="#6ff1ee" />
              <path d={f.top} fill="#e7fbfb" />
            </g>
          )
        })}
      </g>
      {/* the travellers */}
      <g className="bf-flow">
        {JOURNEYS.map((j, k) => {
          const f = cubeFaces({ x: 0, y: 0, w: j.size, s: j.size * 0.7 })
          const style = {
            '--x0': `${j.x0}px`,
            '--y0': `${j.y0}px`,
            '--x1': `${j.x1}px`,
            '--y1': `${j.y1}px`,
            animationDuration: `${j.dur}s`,
            animationDelay: `${j.delay}s`,
          } as React.CSSProperties
          return (
            <g key={k} className="bf-cube" style={style}>
              <path d={f.left} fill="url(#bf-cube-l)" />
              <path d={f.right} fill="url(#bf-cube-r)" />
              <path d={f.top} fill="#d6d6ff" />
            </g>
          )
        })}
      </g>
    </svg>
  )
}
