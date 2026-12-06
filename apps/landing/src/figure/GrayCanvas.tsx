import { useEffect, useRef } from 'react'
import { SIZE } from '../engine/study'

/** Draws the first size*size bytes as grey pixels: an image, or ciphertext as noise. */
export function GrayCanvas({ bytes, size = SIZE }: { bytes: Uint8Array; size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const img = ctx.createImageData(size, size)
    const n = size * size
    for (let i = 0; i < n; i++) {
      const v = bytes[i] ?? 0
      const o = i * 4
      img.data[o] = v
      img.data[o + 1] = v
      img.data[o + 2] = v
      img.data[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }, [bytes, size])
  return <canvas ref={ref} width={size} height={size} />
}
