import { useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js'
import { GlassRing } from '../figure/GlassRing'

const DISCS = 8

/** A thick lens: a disc with a fully rounded rim, revolved from a profile. */
function lens(radius: number, half: number, segments = 96): THREE.LatheGeometry {
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, -half), new THREE.Vector2(radius - half, -half)]
  const steps = 16
  for (let i = 1; i <= steps; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / steps
    pts.push(new THREE.Vector2(radius - half + half * Math.cos(a), half * Math.sin(a)))
  }
  pts.push(new THREE.Vector2(0, half))
  return new THREE.LatheGeometry(pts, segments)
}

/**
 * The opening object: eight glass lenses in a bloom, refracting and
 * dispersing light, spinning slowly and bobbing. Real-time WebGL; falls
 * back to the CSS ring where WebGL is unavailable.
 */
export function GlassBloom() {
  const host = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: 'high-performance' })
    } catch {
      setFallback(true)
      return
    }
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    const phone = window.innerWidth < 960
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, phone ? 1.25 : 1.75))
    renderer.setClearColor(0xffffff, 1)
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.0
    el.appendChild(renderer.domElement)

    const scene = new THREE.Scene()
    scene.background = new THREE.Color(0xffffff)
    const pmrem = new THREE.PMREMGenerator(renderer)
    const env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture
    scene.environment = env

    const camera = new THREE.PerspectiveCamera(30, 1, 0.1, 40)
    camera.position.set(0, 0.3, 9.0)
    camera.lookAt(0, 0, 0)

    const key = new THREE.DirectionalLight(0xffffff, 1.6)
    key.position.set(-4, 6, 6)
    scene.add(key)
    const fill = new THREE.DirectionalLight(0xdffcff, 0.8)
    fill.position.set(5, -3, 4)
    scene.add(fill)

    // a lens 0.24 thick: the material thickness matches the geometry, so the
    // faces stay clear and only the rounded rim takes the cyan tint
    const geo = lens(0.95, 0.12)
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0,
      roughness: 0.02,
      transmission: 1,
      thickness: 0.7,
      ior: 1.5,
      dispersion: phone ? 0 : 6,
      attenuationColor: new THREE.Color(0xd9fbfc),
      attenuationDistance: 3,
      iridescence: 0.8,
      iridescenceIOR: 1.3,
      iridescenceThicknessMinimum: 100,
      iridescenceThicknessMaximum: 420,
      clearcoat: 1,
      clearcoatRoughness: 0.02,
      specularIntensity: 1,
      envMapIntensity: 0.9,
    })
    // the cyan rim of the reference: a thin glass ring around the lens edge
    const rimGeo = new THREE.TorusGeometry(0.93, 0.07, 24, 128)
    const rimMat = new THREE.MeshPhysicalMaterial({
      color: 0x14e7e8,
      emissive: 0x0fd6d8,
      emissiveIntensity: 1.6,
      roughness: 0.12,
      metalness: 0,
      transmission: 0,
      thickness: 0.2,
      ior: 1.5,
      clearcoat: 1,
      iridescence: 1,
      iridescenceIOR: 1.4,
      iridescenceThicknessMinimum: 200,
      iridescenceThicknessMaximum: 600,
    })

    const group = new THREE.Group()
    const tilts: THREE.Group[] = []
    for (let i = 0; i < DISCS; i++) {
      const a = (i / DISCS) * Math.PI * 2
      const holder = new THREE.Group()
      holder.rotation.z = a
      const tilt = new THREE.Group()
      tilt.position.set(0, 1.18, 0.55 * Math.sin(a + 0.4))
      tilt.rotation.x = -0.5
      const mesh = new THREE.Mesh(geo, mat)
      mesh.rotation.x = Math.PI / 2
      const rim = new THREE.Mesh(rimGeo, rimMat)
      tilt.add(mesh)
      tilt.add(rim)
      holder.add(tilt)
      group.add(holder)
      tilts.push(tilt)
    }
    group.rotation.y = 0.3
    group.rotation.x = 0.16
    scene.add(group)

    const resize = () => {
      const w = Math.max(1, el.clientWidth)
      const h = Math.max(1, el.clientHeight || w)
      renderer.setSize(w, h, false)
      camera.aspect = w / h
      camera.updateProjectionMatrix()
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(el)

    let raf = 0
    let running = false
    let visible = true
    let disposed = false
    const t0 = performance.now()
    const frame = (now: number) => {
      const t = (now - t0) / 1000
      group.rotation.z = t * 0.1
      group.position.y = 0.09 * Math.sin(t * 0.8)
      tilts.forEach((d, i) => {
        d.rotation.x = -0.5 + 0.07 * Math.sin(t * 0.9 + i * 0.8)
      })
      renderer.render(scene, camera)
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
    io.observe(el)
    const compiling = renderer
      .compileAsync(scene, camera)
      .then(() => {
        if (disposed) return
        setReady(true)
        start()
      })
      .catch(() => {})

    return () => {
      disposed = true
      cancelAnimationFrame(raf)
      io.disconnect()
      ro.disconnect()
      renderer.domElement.remove()
      // the GL resources go once the shader compile has settled
      compiling.finally(() => {
        geo.dispose()
        mat.dispose()
        rimGeo.dispose()
        rimMat.dispose()
        env.dispose()
        pmrem.dispose()
        renderer.dispose()
      })
    }
  }, [])

  if (fallback) return <GlassRing />
  return <div ref={host} className={`bloom3d${ready ? ' is-ready' : ''}`} aria-hidden="true" />
}
