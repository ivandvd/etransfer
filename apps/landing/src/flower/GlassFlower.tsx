import { useEffect, useRef, useState } from 'react'
import { GlassRing } from '../figure/GlassRing'
import { FlowerRenderer } from './renderer'

/**
 * The opening object: eight glass lenses in a slow pinwheel, traced live
 * on the GPU. Where WebGL2 is missing or fails, the CSS ring stands in.
 */
export function GlassFlower() {
  const host = useRef<HTMLDivElement>(null)
  const [fallback, setFallback] = useState(false)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    const el = host.current
    if (!el) return
    const canvas = document.createElement('canvas')
    canvas.className = 'flower-canvas'
    el.appendChild(canvas)
    let renderer: FlowerRenderer | null = null
    // ?hero=scan puts a slice of the study inside each lens (a look under review)
    const scan = new URLSearchParams(window.location.search).get('hero') === 'scan'
    try {
      renderer = new FlowerRenderer(canvas, {
        scan,
        onReady: () => setReady(true),
        onError: (error) => {
          console.warn('glass flower: falling back to the CSS ring', error)
          setFallback(true)
        },
      })
    } catch {
      canvas.remove()
      setFallback(true)
      return
    }
    return () => {
      renderer?.dispose()
      canvas.remove()
    }
  }, [])

  if (fallback) return <GlassRing />
  return <div ref={host} className={`flower${ready ? ' is-ready' : ''}`} aria-hidden="true" />
}
