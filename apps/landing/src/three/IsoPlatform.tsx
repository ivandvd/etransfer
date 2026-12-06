import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

export interface IsoLabels {
  gateway: [string, string]
  rails: [string, string]
  nodes: [string, string]
  ledger: [string, string]
  badge: string
}

type LabelKey = 'gateway' | 'rails' | 'nodes' | 'ledger'
const LABELS: LabelKey[] = ['gateway', 'rails', 'nodes', 'ledger']

/** Radial glow texture for the sprites under the slabs. */
function glowTexture(color: string): THREE.CanvasTexture {
  const c = document.createElement('canvas')
  c.width = 256
  c.height = 256
  const ctx = c.getContext('2d')!
  const g = ctx.createRadialGradient(128, 128, 0, 128, 128, 128)
  g.addColorStop(0, color)
  g.addColorStop(0.45, color.replace('1)', '0.35)'))
  g.addColorStop(1, color.replace('1)', '0)'))
  ctx.fillStyle = g
  ctx.fillRect(0, 0, 256, 256)
  const tex = new THREE.CanvasTexture(c)
  tex.colorSpace = THREE.SRGBColorSpace
  return tex
}

/**
 * The platform diagram: two slabs in an isometric view, the gateway layer
 * floating above the storage layer, data rails between them, fragments
 * travelling down the rails, a glowing base for the ledger. Labels are DOM
 * elements with leader lines drawn to projected anchor points.
 */
export function IsoPlatform({ labels }: { labels: IsoLabels }) {
  const host = useRef<HTMLDivElement>(null)
  const canvasHost = useRef<HTMLDivElement>(null)
  const svgRef = useRef<SVGSVGElement>(null)
  const labelRefs = useRef<Partial<Record<LabelKey, HTMLDivElement | null>>>({})
  const [ready, setReady] = useState(false)
  const [fallback, setFallback] = useState(false)

  useEffect(() => {
    const el = canvasHost.current
    const root = host.current
    const svg = svgRef.current
    if (!el || !root || !svg) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' })
    } catch {
      setFallback(true)
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75))
    renderer.setClearColor(0x000000, 0)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.1
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env
    scene.environmentIntensity = 0.55

    const camera = new THREE.PerspectiveCamera(24, 1, 0.1, 100)
    camera.position.set(9.4, 8.0, 9.4)
    camera.lookAt(0, 1.0, 0)

    scene.add(new THREE.HemisphereLight(0xffffff, 0x2a2f6b, 0.9))
    const sun = new THREE.DirectionalLight(0xffffff, 1.3)
    sun.position.set(3, 9, 4)
    scene.add(sun)

    const disposables: { dispose: () => void }[] = [env, pmrem]
    const keep = <T extends { dispose: () => void }>(x: T) => {
      disposables.push(x)
      return x
    }

    // base slab: the storage and ledger layer
    const baseGeo = keep(new RoundedBoxGeometry(4.4, 1.0, 4.4, 4, 0.14))
    const baseMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: 0x8c99ff,
        emissive: 0x4a5bff,
        emissiveIntensity: 0.55,
        roughness: 0.32,
        metalness: 0,
        transmission: 0.2,
        thickness: 1.2,
        clearcoat: 0.6,
        clearcoatRoughness: 0.2,
      }),
    )
    const base = new THREE.Mesh(baseGeo, baseMat)
    scene.add(base)
    const plateMat = keep(new THREE.MeshStandardMaterial({ color: 0xd4d8e2, roughness: 0.92, metalness: 0 }))
    const basePlate = new THREE.Mesh(keep(new THREE.BoxGeometry(4.3, 0.06, 4.3)), plateMat)
    basePlate.position.y = 0.52
    scene.add(basePlate)

    // halo around the base edges and a glow on the ground
    const haloMat = keep(
      new THREE.MeshBasicMaterial({ color: 0x6b7cff, transparent: true, opacity: 0.16, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.BackSide }),
    )
    const halo = new THREE.Mesh(keep(new RoundedBoxGeometry(4.75, 1.05, 4.75, 2, 0.3)), haloMat)
    halo.position.y = -0.03
    scene.add(halo)
    const glowTex = keep(glowTexture('rgba(110,125,255,1)'))
    const glowMat = keep(new THREE.SpriteMaterial({ map: glowTex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false }))
    const glow = new THREE.Sprite(glowMat)
    glow.scale.set(6.4, 6.4, 1)
    glow.position.set(0, -0.5, 0)
    scene.add(glow)

    // top slab: the gateway layer
    const topMat = keep(
      new THREE.MeshPhysicalMaterial({
        color: 0xb0b9ff,
        emissive: 0x6b7cff,
        emissiveIntensity: 0.45,
        roughness: 0.3,
        transmission: 0.15,
        thickness: 0.6,
        clearcoat: 0.7,
      }),
    )
    const top = new THREE.Mesh(keep(new RoundedBoxGeometry(3.5, 0.26, 3.5, 3, 0.08)), topMat)
    top.position.y = 2.45
    scene.add(top)
    const topPlate = new THREE.Mesh(keep(new THREE.BoxGeometry(3.42, 0.04, 3.42)), plateMat)
    topPlate.position.y = 2.6
    scene.add(topPlate)

    // pads on the base, ports on the top slab
    const padGeo = keep(new THREE.CylinderGeometry(0.075, 0.075, 0.025, 20))
    const padMat = keep(new THREE.MeshStandardMaterial({ color: 0xf3f5fa, emissive: 0xbfc8ff, emissiveIntensity: 0.3, roughness: 0.6 }))
    const pads = new THREE.InstancedMesh(padGeo, padMat, 64)
    const m = new THREE.Matrix4()
    let k = 0
    for (let i = 0; i < 8; i++) {
      for (let j = 0; j < 8; j++) {
        m.makeTranslation(-1.61 + i * 0.46, 0.57, -1.61 + j * 0.46)
        pads.setMatrixAt(k++, m)
      }
    }
    scene.add(pads)
    const portGeo = keep(new THREE.CylinderGeometry(0.06, 0.06, 0.05, 16))
    const portMat = keep(new THREE.MeshStandardMaterial({ color: 0x1b2040, roughness: 0.5 }))
    const ports = new THREE.InstancedMesh(portGeo, portMat, 36)
    k = 0
    const portPos: THREE.Vector3[] = []
    for (let i = 0; i < 6; i++) {
      for (let j = 0; j < 6; j++) {
        const p = new THREE.Vector3(-1.25 + i * 0.5, 2.64, -1.25 + j * 0.5)
        portPos.push(p)
        m.makeTranslation(p.x, p.y, p.z)
        ports.setMatrixAt(k++, m)
      }
    }
    scene.add(ports)

    // data rails from ports down to the base
    const railIdx = [2, 7, 9, 14, 16, 21, 23, 27, 30, 33]
    const railTop: THREE.Vector3[] = railIdx.map((i) => portPos[i])
    const pos: number[] = []
    const col: number[] = []
    for (const p of railTop) {
      pos.push(p.x, p.y, p.z, p.x, 0.58, p.z)
      col.push(1, 1, 1, 0.55, 0.6, 1)
    }
    const railGeo = keep(new THREE.BufferGeometry())
    railGeo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
    railGeo.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
    const railMat = keep(new THREE.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.7 }))
    scene.add(new THREE.LineSegments(railGeo, railMat))

    // pulses travelling down the rails, and fragments arriving through the gateway
    const pulseGeo = keep(new THREE.SphereGeometry(0.045, 12, 12))
    const pulseMat = keep(new THREE.MeshBasicMaterial({ color: 0xc8fdff }))
    const pulses = railTop.map((p, i) => {
      const s = new THREE.Mesh(pulseGeo, pulseMat)
      s.position.set(p.x, p.y, p.z)
      s.userData.phase = (i * 0.37) % 1
      scene.add(s)
      return s
    })
    const fragGeo = keep(new THREE.BoxGeometry(0.2, 0.2, 0.2))
    const fragMat = keep(new THREE.MeshPhysicalMaterial({ color: 0x14e7e8, emissive: 0x0bb9ba, emissiveIntensity: 0.5, roughness: 0.3, transparent: true }))
    const frags = [0, 1, 2].map((i) => {
      const f = new THREE.Mesh(fragGeo, fragMat.clone())
      disposables.push(f.material as THREE.Material)
      f.userData.rail = railTop[(i * 3 + 1) % railTop.length]
      f.userData.offset = i * 3
      scene.add(f)
      return f
    })

    // anchors for the labels
    const anchors: Record<LabelKey, THREE.Vector3> = {
      gateway: new THREE.Vector3(-1.75, 2.62, 1.6),
      rails: new THREE.Vector3(railTop[4].x, 1.55, railTop[4].z),
      nodes: new THREE.Vector3(2.2, 0.56, -0.9),
      ledger: new THREE.Vector3(-2.2, 0.05, 1.3),
    }
    const lines: Record<LabelKey, SVGPolylineElement> = {} as Record<LabelKey, SVGPolylineElement>
    for (const key of LABELS) {
      const pl = document.createElementNS('http://www.w3.org/2000/svg', 'polyline')
      pl.setAttribute('fill', 'none')
      pl.setAttribute('stroke', 'rgba(255,255,255,0.6)')
      pl.setAttribute('stroke-width', '1')
      svg.appendChild(pl)
      lines[key] = pl
    }
    const dots: Record<LabelKey, SVGCircleElement> = {} as Record<LabelKey, SVGCircleElement>
    for (const key of LABELS) {
      const c = document.createElementNS('http://www.w3.org/2000/svg', 'circle')
      c.setAttribute('r', '3')
      c.setAttribute('fill', '#ffffff')
      svg.appendChild(c)
      dots[key] = c
    }

    let w = 1
    let h = 1
    const labelBoxes: Partial<Record<LabelKey, { x: number; y: number; w: number; h: number; side: 'left' | 'right' }>> = {}
    const measure = () => {
      const rr = root.getBoundingClientRect()
      for (const key of LABELS) {
        const l = labelRefs.current[key]
        if (!l) continue
        const r = l.getBoundingClientRect()
        labelBoxes[key] = { x: r.left - rr.left, y: r.top - rr.top, w: r.width, h: r.height, side: key === 'nodes' ? 'right' : 'left' }
      }
    }
    const resize = () => {
      w = Math.max(1, el.clientWidth)
      h = Math.max(1, el.clientHeight || w)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
      svg.setAttribute('viewBox', `0 0 ${w} ${h}`)
      measure()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(root)

    const v = new THREE.Vector3()
    const project = (p: THREE.Vector3) => {
      v.copy(p).project(camera)
      return { x: ((v.x + 1) / 2) * w, y: ((1 - v.y) / 2) * h }
    }
    const drawLeaders = () => {
      for (const key of LABELS) {
        const a = project(anchors[key])
        const b = labelBoxes[key]
        if (!b) continue
        const ex = b.side === 'left' ? b.x + b.w + 10 : b.x - 10
        const ey = b.y + b.h / 2
        const midx = b.side === 'left' ? ex + (a.x - ex) * 0.45 : ex - (ex - a.x) * 0.45
        lines[key].setAttribute('points', `${ex},${ey} ${midx},${ey} ${a.x},${a.y}`)
        dots[key].setAttribute('cx', String(a.x))
        dots[key].setAttribute('cy', String(a.y))
      }
    }

    let raf = 0
    let running = false
    let visible = true
    let disposed = false
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      top.position.y = 2.45 + 0.04 * Math.sin(t * 0.7)
      topPlate.position.y = top.position.y + 0.15
      ports.position.y = top.position.y - 2.45
      for (const s of pulses) {
        const u = (t * 0.28 + (s.userData.phase as number)) % 1
        s.position.y = 2.6 - u * 2.0
        ;(s.material as THREE.MeshBasicMaterial).opacity = 1
      }
      for (const f of frags) {
        const cycle = 9
        const u = ((t + (f.userData.offset as number)) % cycle) / cycle
        const rail = f.userData.rail as THREE.Vector3
        const mat = f.material as THREE.MeshPhysicalMaterial
        f.position.x = rail.x
        f.position.z = rail.z
        f.rotation.y = t * 0.6
        if (u < 0.22) {
          const s = u / 0.22
          f.position.y = 3.7 - s * 0.95
          mat.opacity = s
        } else if (u < 0.34) {
          f.position.y = 2.75
          mat.opacity = 1
        } else if (u < 0.66) {
          const s = (u - 0.34) / 0.32
          f.position.y = 2.75 - s * 2.07
          mat.opacity = 1
        } else if (u < 0.8) {
          f.position.y = 0.68
          mat.opacity = 1
        } else {
          f.position.y = 0.68
          mat.opacity = 1 - (u - 0.8) / 0.2
        }
      }
      renderer.render(scene, camera)
      drawLeaders()
      if (visible && !reduce && !disposed) raf = requestAnimationFrame(frame)
      else running = false
    }
    const start = () => {
      if (running || disposed) return
      running = true
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
    })
    io.observe(root)
    const compiling = renderer
      .compileAsync(scene, camera)
      .then(() => {
        if (disposed) return
        setReady(true)
        measure()
        start()
      })
      .catch(() => {})

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      renderer.domElement.remove()
      svg.replaceChildren()
      // the GL resources go once the shader compile has settled
      compiling.finally(() => {
        for (const d of disposables) d.dispose()
        renderer.dispose()
      })
    }
  }, [])

  return (
    <div ref={host} className={`iso${ready ? ' is-ready' : ''}${fallback ? ' is-flat' : ''}`} aria-hidden="true">
      <div ref={canvasHost} className="iso-canvas" />
      <svg ref={svgRef} className="iso-lines" />
      {LABELS.map((key) => (
        <div
          key={key}
          className={`iso-label iso-label-${key}`}
          ref={(node) => {
            labelRefs.current[key] = node
          }}
        >
          <b>{labels[key][0]}</b>
          <span>{labels[key][1]}</span>
        </div>
      ))}
      <div className="iso-badge">
        <span className="iso-badge-disc" />
        <span>{labels.badge}</span>
      </div>
    </div>
  )
}
