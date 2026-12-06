import { useEffect, useRef } from 'react'
import { INSTANCES, SIZE, makeSlice } from '../engine/study'

const SHEETS = 9
const GROUND = '#06101c'

/**
 * Concept D's opening film, drawn live from the study's own slices: a row of
 * glass sheets, each carrying one slice, standing in a dark room under one
 * cool light, drifting apart and back the way a study is split into fragments.
 * The left part of the frame stays dark for the headline.
 */
export function HeroFilm() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    const ctx = canvas?.getContext('2d')
    if (!canvas || !ctx) return
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches

    // Each sheet carries one slice drawn at four times the study's resolution,
    // with the dark background made transparent so only the body sits on the glass.
    const R = SIZE * 4
    const sheets = Array.from({ length: SHEETS }, (_, k) => {
      const i = Math.round((k / (SHEETS - 1)) * (INSTANCES - 1))
      const px = makeSlice(i, 4242, R)
      const off = document.createElement('canvas')
      off.width = R
      off.height = R
      const o = off.getContext('2d')!
      const img = o.createImageData(R, R)
      for (let p = 0; p < R * R; p++) {
        const v = px[p]
        img.data[p * 4] = Math.round(70 + v * 0.55)
        img.data[p * 4 + 1] = Math.round(120 + v * 0.5)
        img.data[p * 4 + 2] = Math.round(130 + v * 0.46)
        img.data[p * 4 + 3] = Math.max(0, Math.min(255, (v - 14) * 10))
      }
      o.putImageData(img, 0, 0)
      return off
    })

    const dust = Array.from({ length: 70 }, () => ({
      x: Math.random(),
      y: Math.random(),
      r: 0.4 + Math.random() * 1.1,
      s: 0.02 + Math.random() * 0.05,
      a: 0.12 + Math.random() * 0.3,
    }))

    let w = 1
    let h = 1
    const resize = () => {
      const r = canvas.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      w = Math.max(1, Math.round(r.width))
      h = Math.max(1, Math.round(r.height))
      canvas.width = Math.round(w * dpr)
      canvas.height = Math.round(h * dpr)
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      ctx.imageSmoothingEnabled = true
      ctx.imageSmoothingQuality = 'high'
    }
    resize()
    const ro = new ResizeObserver(resize)
    ro.observe(canvas)

    const t0 = performance.now()
    const ease = (x: number) => 0.5 - 0.5 * Math.cos(Math.PI * x)

    const draw = (now: number) => {
      const t = (now - t0) / 1000
      ctx.fillStyle = GROUND
      ctx.fillRect(0, 0, w, h)

      // one cool light from the right, breathing slowly
      const breath = 0.09 + 0.03 * Math.sin(t * 0.35)
      const light = ctx.createLinearGradient(w, 0, w * 0.4, 0)
      light.addColorStop(0, `rgba(45, 212, 191, ${breath})`)
      light.addColorStop(1, 'rgba(45, 212, 191, 0)')
      ctx.fillStyle = light
      ctx.fillRect(0, 0, w, h)

      // the sheets drift apart and back over twenty-four seconds
      const spread = ease((Math.sin(t * (Math.PI / 12)) + 1) / 2)
      const sheetH = Math.min(h * 0.6, 560)
      const sheetW = sheetH * 0.78
      const x0 = w * 0.47
      const gap = sheetW * (0.17 + 0.17 * spread)
      for (let k = SHEETS - 1; k >= 0; k--) {
        const depth = k / (SHEETS - 1)
        const scale = 1 - depth * 0.34
        const sw = sheetW * scale
        const sh = sheetH * scale
        const x = x0 + k * gap * (1 - depth * 0.25)
        const y = h * 0.5 - sh * 0.5 + depth * sh * 0.06
        if (x > w) continue
        ctx.save()
        ctx.globalAlpha = 0.95 - depth * 0.6
        ctx.beginPath()
        ctx.roundRect(x, y, sw, sh, 5)
        const glass = ctx.createLinearGradient(x, y, x + sw * 0.6, y + sh)
        glass.addColorStop(0, 'rgba(60, 140, 160, 0.26)')
        glass.addColorStop(0.5, 'rgba(20, 70, 95, 0.12)')
        glass.addColorStop(1, 'rgba(40, 110, 135, 0.2)')
        ctx.fillStyle = glass
        ctx.fill()
        ctx.save()
        ctx.clip()
        const side = sw * 0.9
        ctx.globalAlpha *= 0.85
        ctx.drawImage(sheets[k], x + (sw - side) / 2, y + (sh - side) / 2, side, side)
        ctx.restore()
        ctx.lineWidth = 1
        ctx.strokeStyle = `rgba(130, 235, 220, ${0.6 - depth * 0.35})`
        ctx.stroke()
        ctx.restore()
      }

      // dust in the beam
      ctx.fillStyle = 'rgb(160 235 225)'
      for (const d of dust) {
        const x = w * (0.44 + 0.56 * ((d.x + t * d.s * 0.2) % 1))
        const y = h * ((d.y + t * d.s * 0.05) % 1)
        ctx.globalAlpha = d.a * (0.5 + 0.5 * Math.sin(t * 0.8 + d.x * 10))
        ctx.beginPath()
        ctx.arc(x, y, d.r, 0, Math.PI * 2)
        ctx.fill()
      }
      ctx.globalAlpha = 1
    }

    let raf = 0
    let running = false
    let visible = true
    const frame = (now: number) => {
      draw(now)
      if (visible && !reduce) raf = requestAnimationFrame(frame)
      else running = false
    }
    const start = () => {
      if (running) return
      running = true
      raf = requestAnimationFrame(frame)
    }
    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting
      if (visible) start()
    })
    io.observe(canvas)
    start()

    return () => {
      cancelAnimationFrame(raf)
      ro.disconnect()
      io.disconnect()
    }
  }, [])

  return <canvas ref={ref} />
}
