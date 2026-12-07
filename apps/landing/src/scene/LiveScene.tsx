import { useEffect, useState, type CSSProperties } from 'react'
import type { FigureCopy } from '../copy/types'
import type { RunApi } from '../engine/useRun'
import { atLeast, type Phase } from '../engine/phases'
import { INSTANCES, NODE_COUNT, REPLICAS } from '../engine/study'
import { cubeFaces, diamond, poly, ring, sides, type Plate, type Pt } from '../diagram/geometry'

/*
 * The live mechanism as one isometric scene, in the platform diagram's glass:
 * Hospital A on the left with its study of twelve images, four storage nodes
 * in the middle, the ledger as a chain of blocks below them, the capsule
 * between the nodes and Hospital B on the right. Everything is a function of
 * the run state, so the cubes travel between their places as the phases pass
 * and as the proofs are switched on. The cryptography behind it is real; the
 * scene only shows where each fragment is.
 */

export const SCENE_W = 1200
export const SCENE_H = 560

const A: Plate = { cx: 176, cy: 292, w: 136, t: 11 }
const B: Plate = { cx: 1030, cy: 292, w: 136, t: 11 }
const NODES: Plate[] = [
  { cx: 600, cy: 153, w: 68, t: 9 },
  { cx: 740, cy: 223, w: 68, t: 9 },
  { cx: 600, cy: 293, w: 68, t: 9 },
  { cx: 460, cy: 223, w: 68, t: 9 },
]
const CUBE = 10.5
const SLOT_STEP = 21
const LEDGER_Y = 474
const LEDGER_X0 = 430
const LEDGER_STEP = 110
const CAPSULE: Pt = [866, 410]
const KEY: Pt = [176, 150]
const ROOT: Pt = [362, 156]

/** The twelve image places on a hospital plate: three rows of four. */
function studySlot(p: Plate, i: number): Pt {
  const u = (i % 4) - 1.5
  const v = Math.floor(i / 4) - 1
  return [p.cx + (u - v) * SLOT_STEP, p.cy - 6 + (u + v) * (SLOT_STEP / 2)]
}

/** The six fragment places on a node plate: two rows of three. */
function nodeSlot(p: Plate, j: number): Pt {
  const u = (j % 3) - 1
  const v = Math.floor(j / 3) - 0.5
  return [p.cx + (u - v) * 19.5, p.cy - 7 + (u + v) * 9.75]
}

type Look = 'image' | 'cipher' | 'corrupt' | 'open'

const LOOKS: Record<Look, { top: string; left: string; right: string }> = {
  image: { top: '#eceef5', left: '#b9bdcc', right: '#d2d6e3' },
  cipher: { top: '#d6d6ff', left: 'url(#ls-cube-l)', right: 'url(#ls-cube-r)' },
  corrupt: { top: '#ff7a88', left: '#a8303f', right: '#d04858' },
  open: { top: '#e7fbfb', left: '#2fc9c6', right: '#6ff1ee' },
}

/** A cube drawn at the origin; its group carries the place as a CSS transform so moves ease. */
function Cube({ at, look, opacity = 1, delay = 0, from }: { at: Pt; look: Look; opacity?: number; delay?: number; from?: Pt }) {
  // a cube that arrives from somewhere starts there and eases to its place
  const [pos, setPos] = useState<Pt>(from ?? at)
  useEffect(() => {
    if (!from) {
      setPos(at)
      return
    }
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setPos(at))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [at[0], at[1], from?.[0], from?.[1]]) // eslint-disable-line react-hooks/exhaustive-deps
  const f = cubeFaces({ x: 0, y: 0, w: CUBE, s: 7.5 })
  const c = LOOKS[look]
  const style: CSSProperties = { transform: `translate(${pos[0]}px, ${pos[1]}px)`, opacity, transitionDelay: `${delay}ms` }
  return (
    <g className="ls-cube" style={style}>
      <path d={f.left} fill={c.left} />
      <path d={f.right} fill={c.right} />
      <path d={f.top} fill={c.top} />
    </g>
  )
}

function GlassPlate({ p, dim, alarm, onClick }: { p: Plate; dim?: boolean; alarm?: boolean; onClick?: () => void }) {
  const s = sides(p)
  return (
    <g className={`ls-plate${dim ? ' is-dim' : ''}${alarm ? ' is-alarm' : ''}`} onClick={onClick} style={onClick ? { cursor: 'pointer' } : undefined}>
      <g filter="url(#ls-plate-shadow)">
        <path d={s.left} fill="url(#ls-side)" />
        <path d={s.right} fill="url(#ls-side)" />
        <path d={diamond(p.cx, p.cy, p.w, 6)} fill="url(#ls-top)" fillOpacity=".5" stroke="url(#ls-stroke)" strokeWidth=".66" />
      </g>
      {alarm ? <path d={diamond(p.cx, p.cy, p.w, 6)} fill="none" stroke="#ff6b7a" strokeWidth="1.2" /> : null}
    </g>
  )
}

function Badge({ at, r, on, alarm, children }: { at: Pt; r: number; on: boolean; alarm?: boolean; children?: React.ReactNode }) {
  return (
    <g className={`ls-fade${on ? ' is-on' : ''}`}>
      <circle cx={at[0]} cy={at[1]} r={r} fill="url(#ls-top)" fillOpacity=".5" stroke={alarm ? '#ff6b7a' : 'url(#ls-stroke)'} strokeWidth={alarm ? 1.2 : 0.66} filter="url(#ls-plate-shadow)" />
      {children}
    </g>
  )
}

function KeyGlyph({ at, dim }: { at: Pt; dim?: boolean }) {
  const [x, y] = at
  return (
    <g fill="none" stroke={dim ? '#7a7f93' : '#fff'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <circle cx={x - 5} cy={y} r="4.5" />
      <path d={`M${x - 0.5} ${y}h11M${x + 7} ${y}v4M${x + 10.5} ${y}v3`} />
    </g>
  )
}

function LockGlyph({ at, open }: { at: Pt; open: boolean }) {
  const [x, y] = at
  return (
    <g fill="none" stroke={open ? '#fff' : '#ff6b7a'} strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <rect x={x - 7} y={y - 2} width="14" height="10" rx="2" />
      <path d={open ? `M${x - 4} ${y - 2}v-4a4 4 0 0 1 8 0v1` : `M${x - 4} ${y - 2}v-3a4 4 0 0 1 8 0v3`} />
    </g>
  )
}

const head = (h: string, n: number) => h.slice(0, n) + '…'

interface Props {
  run: RunApi
  copy: FigureCopy
  interactive: boolean
}

export function LiveScene({ run, copy, interactive }: Props) {
  const { study, phase, dead, corrupt, aOffline, revoked, ledger, placement, result } = run
  const at = (q: Phase) => atLeast(phase, q)
  const deadSet = new Set(dead)
  const rejected = result && result.ok !== false ? result.rejected : result && result.ok === false && result.reason === 'missing' ? result.rejected : []
  const served = result && result.ok ? result.served : null
  const missing = new Set(result && result.ok === false && result.reason === 'missing' ? result.blobs : [])
  const fetched = at('retrieve') && !!(result && result.ok)

  const statusA = aOffline
    ? copy.statusA.offline
    : at('register')
      ? copy.statusA.register
      : at('place')
        ? copy.statusA.place
        : at('digest')
          ? copy.statusA.digest
          : at('encrypt')
            ? copy.statusA.encrypt
            : at('key')
              ? copy.statusA.key
              : at('source')
                ? copy.statusA.source
                : ''
  let statusB = copy.statusB.idle
  let statusBClass = ''
  if (at('grant')) statusB = copy.statusB.granted
  if (at('retrieve')) {
    if (!result) statusB = copy.statusB.retrieving
    else if (result.ok) {
      if (at('open')) {
        statusB = aOffline ? copy.statusB.openFromNodes : copy.statusB.open
        statusBClass = 'ok'
      } else statusB = copy.statusB.retrieving
    } else if (result.reason === 'revoked') {
      statusB = copy.statusB.deniedRevoked
      statusBClass = 'bad'
    } else {
      statusB = copy.statusB.deniedMissing(result.blobs.length)
      statusBClass = 'bad'
    }
  }
  const rejectedNote = rejected.length ? copy.statusB.rejectedCopy(rejected[0].blob, rejected[0].node) : ''

  // the ledger: the first two entries appear with their phases, the rest at once
  const entries = ledger.filter((_, k) => (k === 0 ? at('register') : k === 1 ? at('grant') : true))

  const studyLook: Look = at('encrypt') ? 'cipher' : 'image'
  const liveCopies = placement.liveCopies
  const addedKeys = new Set(placement.added.map((a) => `${a.blob}:${a.node}`))
  const fromOf = (blob: number, node: number) => placement.added.find((a) => a.blob === blob && a.node === node)?.from

  return (
    <svg className="ls" viewBox={`0 0 ${SCENE_W} ${SCENE_H}`} role="img" aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id="ls-top" cx="100%" cy="0%" r="110%">
          <stop offset="0" stopColor="#9f9ff4" />
          <stop offset="1" stopColor="#fff" />
        </radialGradient>
        <linearGradient id="ls-stroke" x1="0" y1="1" x2="1" y2="0">
          <stop offset="0" stopColor="#8697fd" />
          <stop offset=".42" stopColor="#f3f3ff" />
          <stop offset=".88" stopColor="#8e9cf4" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="ls-side" x1="0" y1="0" x2=".6" y2="1">
          <stop offset="0" stopColor="#8697fd" />
          <stop offset=".42" stopColor="#f3f3ff" />
          <stop offset=".88" stopColor="#8e9cf4" />
          <stop offset="1" stopColor="#fff" />
        </linearGradient>
        <linearGradient id="ls-cube-l" x1="0" y1="0" x2=".7" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <linearGradient id="ls-cube-r" x1="0" y1="0" x2=".3" y2="1">
          <stop offset="0" stopColor="#8b9bfd" />
          <stop offset="1" stopColor="#d6d6ff" />
        </linearGradient>
        <linearGradient id="ls-line" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#8b9bfd" stopOpacity=".2" />
          <stop offset=".5" stopColor="#c9d0ff" stopOpacity=".9" />
          <stop offset="1" stopColor="#8b9bfd" stopOpacity=".2" />
        </linearGradient>
        <filter id="ls-plate-shadow" x="-12%" y="-25%" width="124%" height="160%" colorInterpolationFilters="sRGB">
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

      {/* rails: from the source to the nodes, from the nodes to the recipient */}
      <path d="M312 292C360 292 380 223 392 223" fill="none" stroke="url(#ls-line)" strokeWidth=".8" />
      <path d="M808 223C830 223 850 292 894 292" fill="none" stroke="url(#ls-line)" strokeWidth=".8" />
      <path d={`M${CAPSULE[0] - 26} ${CAPSULE[1]}H${LEDGER_X0 + LEDGER_STEP + 12}V${LEDGER_Y - 16}`} fill="none" stroke="url(#ls-line)" strokeWidth=".8" opacity=".5" />

      {/* hospital A */}
      <GlassPlate p={A} dim={aOffline} />
      <text x={A.cx - A.w} y={A.cy - 100} className="ls-label">{copy.hospitalA}</text>
      <text x={A.cx - A.w} y={A.cy - 83} className="ls-sub">{copy.sourceSub}</text>
      <text x={A.cx - A.w} y={A.cy + 104} className={`ls-status${aOffline ? ' is-bad' : ''}`}>{statusA}</text>

      {/* the study on A: twelve images, encrypted in place, kept by the hospital once copied out */}
      <g className="ls-study">
        {Array.from({ length: INSTANCES }, (_, i) => (
          <Cube key={i} at={studySlot(A, i)} look={studyLook} opacity={!at('source') ? 0 : at('place') ? 0.32 : 1} delay={at('source') && !at('encrypt') ? i * 40 : 0} />
        ))}
      </g>

      {/* the key and the root */}
      <Badge at={KEY} r={17} on={at('key')}>
        <KeyGlyph at={KEY} />
      </Badge>
      <text x={KEY[0] + 26} y={KEY[1] - 4} className={`ls-sub ls-fade${at('key') ? ' is-on' : ''}`}>{copy.key}</text>
      <text x={KEY[0] + 26} y={KEY[1] + 12} className={`ls-mono ls-fade${at('key') ? ' is-on' : ''}`}>AES-256-GCM</text>
      <g className={`ls-fade${at('digest') ? ' is-on' : ''}`}>
        {Array.from({ length: INSTANCES }, (_, i) => {
          const s = studySlot(A, i)
          return <path key={i} d={`M${s[0]} ${s[1] - 8}L${ROOT[0]} ${ROOT[1] + 14}`} fill="none" stroke="#c9d0ff" strokeWidth=".5" opacity=".45" />
        })}
      </g>
      <Badge at={ROOT} r={15} on={at('digest')}>
        <circle cx={ROOT[0]} cy={ROOT[1]} r="3.5" fill="#14e7e8" />
      </Badge>
      <g className={`ls-fade${at('digest') ? ' is-on' : ''}`}>
        <text x={ROOT[0] + 22} y={ROOT[1] - 2} className="ls-sub">{copy.root}</text>
        <text x={ROOT[0] + 22} y={ROOT[1] + 13} className="ls-mono">{study ? head(study.root, 14) : ''}</text>
        <text x={ROOT[0] + 22} y={ROOT[1] + 30} className="ls-sub">{copy.manifest} · <tspan className="ls-mono">{study ? head(study.manifestDigest, 10) : ''}</tspan></text>
      </g>

      {/* the nodes */}
      <text x={600} y={78} className="ls-label" textAnchor="middle">{copy.nodes}</text>
      <text x={600} y={95} className={`ls-sub ls-fade${at('place') ? ' is-on' : ''}`} textAnchor="middle">{copy.copies(liveCopies, INSTANCES * REPLICAS)}</text>
      {NODES.map((p, n) => (
        <g key={n}>
          <GlassPlate p={p} dim={deadSet.has(n)} alarm={deadSet.has(n)} onClick={interactive ? () => run.toggleNode(n) : undefined} />
          <text x={p.cx} y={p.cy + p.t + 30} className={`ls-sub${deadSet.has(n) ? ' is-bad' : ''}`} textAnchor="middle">
            {deadSet.has(n) ? copy.off : n + 1}
          </text>
        </g>
      ))}
      {/* the fragments on the nodes: two copies of each, from the source's places */}
      <g className="ls-copies">
        {NODES.map((p, n) =>
          placement.nodeBlobs[n].map((blob) => {
            const slot = nodeSlot(p, Math.max(0, placement.nodeBlobs[n].indexOf(blob)))
            const isDead = deadSet.has(n)
            const isCorrupt = corrupt !== null && corrupt.blob === blob && corrupt.node === n
            const added = addedKeys.has(`${blob}:${n}`)
            const from = added ? fromOf(blob, n) : undefined
            const fromPos = from !== undefined ? nodeSlot(NODES[from], Math.max(0, placement.nodeBlobs[from].indexOf(blob))) : undefined
            return (
              <Cube
                key={`${blob}:${n}`}
                at={at('place') ? slot : studySlot(A, blob)}
                from={fromPos}
                look={isCorrupt ? 'corrupt' : 'cipher'}
                opacity={!at('place') ? 0 : isDead ? 0.15 : 1}
                delay={at('place') ? blob * 45 : 0}
              />
            )
          }),
        )}
      </g>

      {/* the ledger */}
      <text x={LEDGER_X0 - 12} y={LEDGER_Y - 36} className="ls-label">{copy.ledger}</text>
      <text x={LEDGER_X0 - 12} y={LEDGER_Y - 20} className="ls-sub">{copy.ledgerSub}</text>
      <g className="ls-ledger">
        {entries.map((e, k) => {
          const x = LEDGER_X0 + k * LEDGER_STEP
          const f = cubeFaces({ x, y: LEDGER_Y, w: 12, s: 9 })
          return (
            <g key={e.hash} className="ls-fade is-on">
              {k > 0 ? <path d={`M${x - LEDGER_STEP + 12} ${LEDGER_Y}H${x - 12}`} stroke="#8b9bfd" strokeWidth=".8" /> : null}
              <path d={f.left} fill="url(#ls-cube-l)" />
              <path d={f.right} fill="url(#ls-cube-r)" />
              <path d={f.top} fill={e.kind === 'revoke' ? '#ff7a88' : '#d6d6ff'} />
              <text x={x} y={LEDGER_Y + 32} className="ls-mono" textAnchor="middle">{head(e.hash, 8)}</text>
              <text x={x} y={LEDGER_Y + 47} className="ls-tiny" textAnchor="middle">
                {copy.entry[e.kind].split(' · ').map((line, i) => (
                  <tspan key={i} x={x} dy={i === 0 ? 0 : '1.25em'}>
                    {line}
                  </tspan>
                ))}
              </text>
            </g>
          )
        })}
      </g>

      {/* the capsule */}
      <Badge at={CAPSULE} r={24} on={at('grant')} alarm={revoked}>
        <LockGlyph at={CAPSULE} open={!revoked} />
      </Badge>
      <text x={CAPSULE[0]} y={CAPSULE[1] + 46} className={`ls-sub ls-fade${at('grant') ? ' is-on' : ''}${revoked ? ' is-bad' : ''}`} textAnchor="middle">
        <tspan x={CAPSULE[0]} className="ls-label">{copy.capsule}</tspan>
        <tspan x={CAPSULE[0]} dy="16">{revoked ? copy.capsuleRevoked : copy.capsuleFor}</tspan>
      </text>

      {/* hospital B: its places fill from the nodes, one good copy of each fragment */}
      <GlassPlate p={B} />
      <text x={B.cx - B.w} y={B.cy - 100} className="ls-label">{copy.hospitalB}</text>
      <text x={B.cx - B.w} y={B.cy - 83} className="ls-sub">{copy.recipientSub}</text>
      <g className="ls-slots">
        {Array.from({ length: INSTANCES }, (_, i) => {
          const s = studySlot(B, i)
          return <path key={i} d={poly([[s[0], s[1] - CUBE / 2], [s[0] + CUBE, s[1]], [s[0], s[1] + CUBE / 2], [s[0] - CUBE, s[1]]])} fill="none" stroke={missing.has(i) ? '#ff6b7a' : '#ffffff'} strokeOpacity={missing.has(i) ? 0.9 : 0.25} strokeWidth=".7" strokeDasharray="2 2" />
        })}
      </g>
      <g className="ls-received">
        {Array.from({ length: INSTANCES }, (_, i) => {
          const node = served ? served[i] : placement.holders[i][0]
          const fromPos = node !== undefined && node >= 0 ? nodeSlot(NODES[node], Math.max(0, placement.nodeBlobs[node].indexOf(i))) : studySlot(A, i)
          const show = fetched && !revoked
          return <Cube key={i} at={show ? studySlot(B, i) : fromPos} look={at('open') ? 'open' : 'cipher'} opacity={show ? 1 : 0} delay={show ? i * 45 : 0} />
        })}
      </g>
      <text x={B.cx - B.w + 30} y={B.cy + 104} className={`ls-status${statusBClass ? ' is-' + statusBClass : ''}`}>{statusB}</text>
      {rejectedNote ? (
        <text x={B.cx - B.w + 30} y={B.cy + 121} className="ls-sub is-bad">
          {rejectedNote.split(' · ').map((line, i) => (
            <tspan key={i} x={B.cx - B.w + 30} dy={i === 0 ? 0 : '1.25em'}>
              {line}
            </tspan>
          ))}
        </text>
      ) : null}
      {rejected.map((r) => {
        const s = nodeSlot(NODES[r.node], Math.max(0, placement.nodeBlobs[r.node].indexOf(r.blob)))
        return <path key={`${r.blob}:${r.node}`} d={ring(s[0], s[1] - 2, 9)} fill="none" stroke="#ff6b7a" strokeWidth="1" />
      })}
      {run.lastRepair === 'blocked' ? <text x={600} y={LEDGER_Y + 72} className="ls-sub is-bad" textAnchor="middle">{copy.repairBlocked}</text> : null}
      {run.lastRepair === 'nothing' ? <text x={600} y={LEDGER_Y + 72} className="ls-sub" textAnchor="middle">{copy.nothingToRepair}</text> : null}
      {NODE_COUNT > 4 ? null : null}
    </svg>
  )
}
