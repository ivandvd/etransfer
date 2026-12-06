import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react'
import type { FigureCopy } from '../copy/types'
import type { RunApi } from '../engine/useRun'
import { atLeast, type Phase } from '../engine/phases'
import { INSTANCES, NODE_COUNT, REPLICAS, type Study } from '../engine/study'
import { GrayCanvas } from './GrayCanvas'
import * as L from './layout'

interface Props {
  run: RunApi
  copy: FigureCopy
  interactive: boolean
}

/**
 * The drawn mechanism. Everything is a function of the run state, so the
 * figure can be scrolled backwards and forwards and the transitions carry
 * the tiles between the states.
 */
export function Figure({ run, copy, interactive }: Props) {
  const ref = useRef<HTMLDivElement>(null)
  const [k, setK] = useState(0)
  const [mounted, setMounted] = useState(false)

  useEffect(() => {
    setMounted(true)
  }, [])

  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const measure = () => setK(el.clientWidth / L.W)
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [])

  return (
    <div ref={ref} className="fig" aria-hidden="true">
      {mounted && k > 0 && run.study ? (
        <Scene run={run} study={run.study} copy={copy} k={k} interactive={interactive} />
      ) : null}
    </div>
  )
}

const head = (h: string, n: number) => h.slice(0, n) + '…'

function tileStyle(pos: L.Pos, scale: number, k: number, opacity: number, delayMs: number): CSSProperties {
  return {
    width: L.TILE * k,
    height: L.TILE * k,
    transform: `translate(${pos.x * k}px, ${pos.y * k}px) scale(${scale})`,
    opacity,
    transitionDelay: `${delayMs}ms`,
  }
}

interface TileProps {
  pos: L.Pos
  scale: number
  from?: { pos: L.Pos; scale: number }
  k: number
  opacity: number
  delay: number
  className: string
  onClick?: () => void
  children: ReactNode
}

/** A tile that can enter from another place and travel to its own. */
function Tile({ pos, scale, from, k, opacity, delay, className, onClick, children }: TileProps) {
  const [settled, setSettled] = useState(!from)
  useEffect(() => {
    if (settled) return
    let inner = 0
    const outer = requestAnimationFrame(() => {
      inner = requestAnimationFrame(() => setSettled(true))
    })
    return () => {
      cancelAnimationFrame(outer)
      cancelAnimationFrame(inner)
    }
  }, [settled])
  const p = settled || !from ? pos : from.pos
  const s = settled || !from ? scale : from.scale
  return (
    <div className={className} style={tileStyle(p, s, k, opacity, delay)} onClick={onClick}>
      {children}
    </div>
  )
}

function Label({
  k,
  x,
  y,
  title,
  sub,
  dim,
  subClass,
  width,
  align,
}: {
  k: number
  x: number
  y: number
  title: string
  sub?: string
  dim?: boolean
  subClass?: string
  width?: number
  align?: 'left' | 'right'
}) {
  return (
    <div
      className="lbl"
      style={{
        left: x * k,
        top: y * k,
        width: width ? width * k : undefined,
        whiteSpace: width ? 'normal' : 'nowrap',
        textAlign: align ?? 'left',
        opacity: dim ? 0.4 : 1,
      }}
    >
      <b style={{ fontSize: Math.max(10, 12 * k) }}>{title}</b>
      <span className={subClass} style={{ fontSize: Math.max(10, 10.5 * k), minHeight: Math.max(10, 10.5 * k) * 1.25 }}>
        {sub ?? ''}
      </span>
    </div>
  )
}

function treePositions(levels: string[][]): L.Pos[][] {
  const pos: L.Pos[][] = []
  const n0 = levels[0].length
  pos[0] = levels[0].map((_, i) => ({ x: 7 + (i * (L.COL_W - 14)) / (n0 - 1), y: 6 }))
  for (let l = 1; l < levels.length; l++) {
    pos[l] = levels[l].map((_, j) => {
      const a = pos[l - 1][2 * j]
      const b = pos[l - 1][2 * j + 1] ?? a
      return { x: (a.x + b.x) / 2, y: 6 + l * 32 }
    })
  }
  return pos
}

function Scene({
  run,
  study,
  copy,
  k,
  interactive,
}: {
  run: RunApi
  study: Study
  copy: FigureCopy
  k: number
  interactive: boolean
}) {
  const { phase, dead, placement, corrupt, aOffline, revoked, result, ledger } = run
  const deadSet = new Set(dead)
  const at = (q: Phase) => atLeast(phase, q)
  const u = (n: number) => n * k
  const fs = (n: number) => Math.max(10, n * k)
  // Below about 480px the figure drops its secondary texts and keeps the mechanism.
  const compact = k < 0.8
  const hexLen = compact ? 12 : 18
  const clickable = interactive && at('place')

  const copies: { blob: number; node: number; slot: number; from: number | null }[] = []
  placement.nodeBlobs.forEach((blobs, n) =>
    blobs.forEach((blob, slot) => {
      const add = placement.added.find((a) => a.blob === blob && a.node === n)
      copies.push({ blob, node: n, slot, from: add ? add.from : null })
    }),
  )
  const slotOf = (n: number, blob: number) => Math.max(0, placement.nodeBlobs[n].indexOf(blob))

  const rejected = result && result.ok !== false ? result.rejected : result && result.ok === false && result.reason === 'missing' ? result.rejected : []
  const isRejected = (blob: number, node: number) => rejected.some((r) => r.blob === blob && r.node === node)
  const served = result && result.ok ? result.served : null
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

  const entries = ledger
    .filter((e) => (e.kind === 'register' ? at('register') : e.kind === 'grant' ? at('grant') : at('open')))
    .slice(-5)

  const tree = treePositions(study.levels)

  return (
    <>
      {/* Hospital A: the source, the only place with plaintext */}
      <Label k={k} x={0} y={0} title={copy.hospitalA} sub={compact ? undefined : copy.sourceSub} dim={aOffline} />
      {study.slices.map((s, i) => (
        <div key={`a${i}`} className="tile" style={tileStyle(L.aTile(i), 1, k, at('source') ? (aOffline ? 0.2 : 1) : 0, i * 40)}>
          <GrayCanvas bytes={s} />
        </div>
      ))}
      <div
        className={`status${aOffline ? ' bad' : ''}`}
        style={{
          left: 0,
          top: u(L.STATUS_A_Y),
          width: compact ? u(L.COL_M - 20) : undefined,
          whiteSpace: compact ? 'normal' : 'nowrap',
          lineHeight: 1.2,
          fontSize: fs(10.5),
          opacity: statusA ? 1 : 0,
        }}
      >
        {statusA}
      </div>

      {/* Study key, digests, root, manifest */}
      <Label k={k} x={L.COL_M} y={0} title={copy.key} sub={!compact && at('key') ? 'AES-256-GCM' : ''} />
      <div className="lbl mono fade" style={{ left: u(L.COL_M), top: u(L.A_Y), fontSize: fs(10.5), opacity: at('key') ? 1 : 0 }}>
        {compact ? 'AES-256-GCM' : head(study.keyHex, hexLen + 6)}
      </div>
      {!compact ? (
        <div className="lbl fade" style={{ left: u(L.COL_M), top: u(56), opacity: at('digest') ? 1 : 0 }}>
          <span style={{ fontSize: fs(10.5) }}>{copy.digests}</span>
        </div>
      ) : null}
      <svg
        className="merkle fade"
        style={{ left: u(L.COL_M), top: u(72), opacity: at('digest') ? 1 : 0 }}
        width={u(L.COL_W)}
        height={u(140)}
        viewBox={`0 0 ${L.COL_W} 140`}
      >
        {tree.slice(1).map((level, li) =>
          level.map((p, j) => {
            const kids = [tree[li][2 * j], tree[li][2 * j + 1]].filter(Boolean)
            return kids.map((c, ci) => <line key={`l${li}-${j}-${ci}`} x1={c.x} y1={c.y} x2={p.x} y2={p.y} />)
          }),
        )}
        {tree.map((level, li) =>
          level.map((p, j) => (
            <circle key={`c${li}-${j}`} cx={p.x} cy={p.y} r={li === tree.length - 1 ? 3.5 : 2} className={li === tree.length - 1 ? 'root' : undefined} />
          )),
        )}
      </svg>
      <div className="lbl fade" style={{ left: u(L.COL_M), top: u(214), opacity: at('digest') ? 1 : 0 }}>
        <span style={{ fontSize: fs(10.5) }}>{copy.root}</span>
        <b className="mono" style={{ fontSize: fs(10.5), fontWeight: 400, color: 'var(--color-accent)' }}>{head(study.root, hexLen + 6)}</b>
      </div>
      {!compact ? (
        <div className="lbl fade" style={{ left: u(L.COL_M), top: u(L.STATUS_A_Y + 6), opacity: at('digest') ? 1 : 0 }}>
          <span className="mono" style={{ fontSize: fs(10.5) }}>
            {copy.manifest} · {head(study.manifestDigest, hexLen - 6)}
          </span>
        </div>
      ) : null}

      {/* Storage nodes */}
      <Label
        k={k}
        x={L.COL_N}
        y={0}
        title={compact ? copy.nodesShort : copy.nodes}
        sub={!compact && at('place') ? copy.copies(placement.liveCopies, INSTANCES * REPLICAS) : ''}
        subClass={placement.missing.length ? 'bad' : undefined}
      />
      {compact ? (
        <div
          className={`lbl mono${placement.missing.length ? ' bad' : ' muted'}`}
          style={{ left: u(L.COL_N), top: u(L.NODE_Y + L.NODE_H + 30), fontSize: fs(10.5), opacity: at('place') ? 1 : 0 }}
        >
          {copy.copies(placement.liveCopies, INSTANCES * REPLICAS)}
        </div>
      ) : null}
      {Array.from({ length: NODE_COUNT }, (_, n) => {
        const isDead = deadSet.has(n)
        return (
          <div
            key={`n${n}`}
            className={`node${isDead ? ' is-dead' : ''}${clickable ? ' is-click' : ''}`}
            style={{ left: u(L.nodeX(n)), top: u(L.NODE_Y), width: u(L.NODE_W), height: u(L.NODE_H), opacity: at('source') ? 1 : 0 }}
            onClick={clickable ? () => run.toggleNode(n) : undefined}
          />
        )
      })}
      {Array.from({ length: NODE_COUNT }, (_, n) => (
        <div
          key={`nl${n}`}
          className={`lbl mono${deadSet.has(n) ? ' bad' : ' muted'}`}
          style={{
            left: u(L.nodeX(n)),
            top: u(L.NODE_Y + L.NODE_H + 6),
            width: u(L.NODE_W),
            textAlign: 'center',
            fontSize: fs(10.5),
            opacity: at('source') ? 1 : 0,
          }}
        >
          {deadSet.has(n) ? copy.off : n + 1}
        </div>
      ))}

      {/* Ciphertext copies: staged at the source, then travelling to the nodes */}
      {copies.map((c) => {
        const home = L.aTile(c.blob)
        const placed = at('place')
        const pos = placed ? L.slotPos(c.node, c.slot) : home
        const from = placed && c.from !== null ? { pos: L.slotPos(c.from, slotOf(c.from, c.blob)), scale: L.SLOT / L.TILE } : undefined
        const isDead = deadSet.has(c.node)
        const damaged = corrupt !== null && corrupt.blob === c.blob && corrupt.node === c.node
        const bad = damaged || isRejected(c.blob, c.node)
        const canClick = clickable && !isDead
        return (
          <Tile
            key={`c${c.blob}-${c.node}`}
            pos={pos}
            from={from}
            scale={placed ? L.SLOT / L.TILE : 1}
            k={k}
            opacity={at('encrypt') ? (isDead ? 0.15 : 1) : 0}
            delay={c.blob * 40}
            className={`tile cipher${bad ? ' is-bad' : ''}${canClick ? ' is-click' : ''}`}
            onClick={canClick ? () => (damaged ? run.restoreByte() : run.flipByte({ blob: c.blob, node: c.node })) : undefined}
          >
            <GrayCanvas bytes={study.blobs[c.blob].cipher} />
          </Tile>
        )
      })}

      {/* Ledger */}
      <Label k={k} x={L.COL_N} y={L.LEDGER_Y} title={copy.ledger} sub={compact ? undefined : copy.ledgerSub} />
      <div className="ledger" style={{ left: u(L.COL_N), top: u(L.LEDGER_Y + (compact ? 26 : 34)), width: u(L.W - L.COL_N) }}>
        {entries.map((e) => (
          <div key={e.hash} className="entry" style={{ marginBottom: u(compact ? 5 : 9), lineHeight: 1.3 }}>
            <div className="entry-kind" style={{ fontSize: fs(11) }}>
              {copy.entry[e.kind]}
              {e.kind === 'repair' ? ` · ${e.ref}` : ''}
            </div>
            {!compact ? (
              <div className="mono muted" style={{ fontSize: fs(10.5) }}>
                {head(e.hash, hexLen + 8)}
              </div>
            ) : null}
          </div>
        ))}
      </div>

      {/* Capsule: the study key sealed for Hospital B */}
      <Label
        k={k}
        x={L.COL_M}
        y={330}
        width={L.COL_W}
        title={copy.capsule}
        sub={at('grant') ? (revoked ? copy.capsuleRevoked : compact ? undefined : copy.capsuleFor) : ''}
        subClass={revoked ? 'bad' : undefined}
      />
      <div
        className={`capsule${revoked ? ' is-revoked' : ''}`}
        style={{ left: u(L.COL_M), top: u(L.B_Y + 12), width: u(L.COL_W), height: u(L.TILE), opacity: at('grant') ? 1 : 0 }}
      >
        <div className="mono" style={{ fontSize: fs(10.5), lineHeight: 1.35, color: revoked ? 'var(--color-muted)' : undefined }}>
          {study.capsuleHex.slice(0, hexLen + 2)}
          {compact ? null : (
            <>
              <br />
              {study.capsuleHex.slice(hexLen + 2, hexLen * 2 + 4)}
            </>
          )}
        </div>
      </div>
      <div className="lbl mono muted fade" style={{ left: u(L.COL_M), top: u(L.B_Y + 12 + L.TILE + 8), fontSize: fs(10.5), opacity: at('grant') ? 1 : 0 }}>
        RSA-OAEP · {head(study.grantId, hexLen - 2)}
      </div>

      {/* Hospital B: the recipient */}
      <Label k={k} x={0} y={330} title={copy.hospitalB} sub={compact ? undefined : copy.recipientSub} />
      {Array.from({ length: INSTANCES }, (_, i) => (
        <div key={`s${i}`} className="slot" style={{ left: u(L.bTile(i).x), top: u(L.bTile(i).y), width: u(L.TILE), height: u(L.TILE) }} />
      ))}
      {served
        ? Array.from({ length: INSTANCES }, (_, i) => {
            const n = served[i]
            const slot = { pos: L.slotPos(n, slotOf(n, i)), scale: L.SLOT / L.TILE }
            return (
              <Tile
                key={`f${i}`}
                pos={fetched ? L.bTile(i) : slot.pos}
                from={slot}
                scale={fetched ? 1 : slot.scale}
                k={k}
                opacity={fetched && !at('open') ? 1 : 0}
                delay={i * 40}
                className="tile cipher"
              >
                <GrayCanvas bytes={study.blobs[i].cipher} />
              </Tile>
            )
          })
        : null}
      {result && result.ok
        ? result.slices.map((s, i) => (
            <div key={`b${i}`} className="tile" style={tileStyle(L.bTile(i), 1, k, at('open') ? 1 : 0, 400 + i * 40)}>
              <GrayCanvas bytes={s} />
            </div>
          ))
        : null}
      <div className={`status ${statusBClass}`} style={{ left: 0, top: u(L.STATUS_B_Y), fontSize: fs(10.5) }}>
        {statusB}
      </div>
      {at('retrieve') && rejected.length > 0 ? (
        <div className="status bad" style={{ left: 0, top: u(L.STATUS_B_Y + 15), fontSize: fs(10.5) }}>
          {copy.statusB.rejectedCopy(rejected[0].blob, rejected[0].node)}
        </div>
      ) : null}
    </>
  )
}
