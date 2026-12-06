import { useEffect, useRef } from 'react'
import { SIZE } from '../engine/study'

/** Draws the first SIZE*SIZE bytes as grey pixels: an image, or ciphertext as noise. */
export function GrayCanvas({ bytes }: { bytes: Uint8Array }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const c = ref.current
    const ctx = c?.getContext('2d')
    if (!c || !ctx) return
    const img = ctx.createImageData(SIZE, SIZE)
    const n = SIZE * SIZE
    for (let i = 0; i < n; i++) {
      const v = bytes[i] ?? 0
      const o = i * 4
      img.data[o] = v
      img.data[o + 1] = v
      img.data[o + 2] = v
      img.data[o + 3] = 255
    }
    ctx.putImageData(img, 0, 0)
  }, [bytes])
  return <canvas ref={ref} width={SIZE} height={SIZE} />
}
