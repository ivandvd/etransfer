import { useEffect, useState } from 'react'
import { INSTANCES, SIZE, makeSlice } from '../engine/study'
import { GrayCanvas } from './GrayCanvas'

const PETALS = 8
const RES = SIZE * 2

/**
 * The opening object: eight glass tiles in a ring, each carrying one slice of
 * the study, tilted into perspective, spinning slowly and bobbing. CSS 3D
 * transforms only, so it costs nothing to run.
 */
export function GlassRing() {
  const [slices, setSlices] = useState<Uint8Array[] | null>(null)
  useEffect(() => {
    setSlices(Array.from({ length: PETALS }, (_, i) => makeSlice(Math.round((i / (PETALS - 1)) * (INSTANCES - 1)), 7, RES)))
  }, [])
  return (
    <div className="bloom" aria-hidden="true">
      <div className="bloom-bob">
        <div className="bloom-tilt">
          <div className="bloom-spin">
            {Array.from({ length: PETALS }, (_, i) => (
              <div key={i} className="petal" style={{ transform: `rotateZ(${i * (360 / PETALS)}deg) translateY(-82%) rotateX(-42deg)` }}>
                <div className="petal-edge">
                  <div className="petal-glass">{slices ? <GrayCanvas bytes={slices[i]} size={RES} /> : null}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}

/** Two large glass tiles for the closing call, the same material as the ring. */
export function GlassPair() {
  const [slices, setSlices] = useState<Uint8Array[] | null>(null)
  useEffect(() => {
    setSlices([makeSlice(5, 11, RES), makeSlice(8, 11, RES)])
  }, [])
  return (
    <div className="pair" aria-hidden="true">
      {[0, 1].map((i) => (
        <div key={i} className={`pair-tile pair-tile-${i}`}>
          <div className="petal-edge">
            <div className="petal-glass">{slices ? <GrayCanvas bytes={slices[i]} size={RES} /> : null}</div>
          </div>
        </div>
      ))}
    </div>
  )
}
