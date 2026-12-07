// Runs the glass flower on a canvas: compiles the shader without blocking,
// sizes the backing store to device pixels within a budget, keeps the spin
// going while the canvas is on screen, eases the pointer parallax, and drops
// rays per pixel (then resolution) when frames run slow.
import { FRAGMENT, VERTEX } from './shader'
import { PETALS, lensMatrices } from './scene'
import { INSTANCES, makeSlice } from '../engine/study'

/** rays per pixel while the flower moves, and for a frame drawn at rest */
const LIVE_SAMPLES = 4
const STILL_SAMPLES = 16
/** how fast the flower's own time runs */
const SPEED = 1.3
const ZOOM = 1.08
/** pointer tilt, in radians at the window's edge */
const PARALLAX_YAW = 0.066 * 2.8
const PARALLAX_PITCH = 0.048 * 2.8
/** easing rate of yaw, pitch and zoom towards their targets, per second */
const EASE = 14
const MAX_DT = 0.06
/** backing store: at most 2 device pixels per CSS pixel, and at most this many pixels (fewer on phones) */
const MAX_RATIO = 2
const PIXEL_BUDGET = 1.6e6
const PHONE_PIXEL_BUDGET = 0.8e6
/** the governor judges every WINDOW frames */
const WINDOW = 20
const SLOW_FPS = 48
const SMOOTH_FPS = 57
const HEALTHY_WINDOWS = 5

export interface FlowerCallbacks {
  /** put a slice of the study inside each lens */
  scan?: boolean
  /** the first frame is on the canvas */
  onReady(): void
  /** WebGL is unusable; the caller should show something else */
  onError(error: unknown): void
}

const UNIFORMS = ['uResolution', 'uZoom', 'uIridescence', 'uThickness', 'uDispersion', 'uSamples', 'uSteps', 'uStepsInside', 'uLenses', 'uSlices', 'uScan'] as const
/** the slice atlas: eight slices of SLICE_PX a side in a 4 by 2 grid */
const SLICE_PX = 256
const SLICE_SEED = 4242

function sliceAtlas(): Uint8Array {
  const w = SLICE_PX * 4
  const atlas = new Uint8Array(w * SLICE_PX * 2)
  for (let k = 0; k < PETALS; k++) {
    const slice = makeSlice(Math.round((k / (PETALS - 1)) * (INSTANCES - 1)), SLICE_SEED, SLICE_PX)
    const ox = (k % 4) * SLICE_PX
    const oy = Math.floor(k / 4) * SLICE_PX
    for (let y = 0; y < SLICE_PX; y++) atlas.set(slice.subarray(y * SLICE_PX, (y + 1) * SLICE_PX), (oy + y) * w + ox)
  }
  return atlas
}
type Uniform = (typeof UNIFORMS)[number]

export class FlowerRenderer {
  private readonly gl: WebGL2RenderingContext
  private readonly loc = {} as Record<Uniform, WebGLUniformLocation | null>
  private readonly lenses = new Float32Array(16 * PETALS)
  private readonly state = { time: 0, yaw: 0, pitch: 0, zoom: 1 }
  private readonly target = { yaw: 0, pitch: 0, zoom: ZOOM }
  private readonly reduce = matchMedia('(prefers-reduced-motion: reduce)')
  private readonly cleanup = new AbortController()
  private resizeObserver: ResizeObserver | null = null
  private intersection: IntersectionObserver | null = null
  private devicePixels: [number, number] | null = null
  private texture: WebGLTexture | null = null
  private raf = 0
  private previous = 0
  private ready = false
  private drawn = false
  private visible = true
  private disposed = false
  /** extra scale on the backing store, lowered by the governor on slow devices */
  private scale = 1
  private samples = LIVE_SAMPLES
  private ceiling = LIVE_SAMPLES
  private probing = false
  private healthy = 0
  private intervals: number[] = []

  constructor(
    private readonly canvas: HTMLCanvasElement,
    private readonly callbacks: FlowerCallbacks,
  ) {
    const gl = canvas.getContext('webgl2', {
      alpha: true,
      premultipliedAlpha: true,
      antialias: false,
      depth: false,
      stencil: false,
      powerPreference: 'high-performance',
    })
    if (!gl) throw new Error('WebGL2 is not available')
    this.gl = gl
    canvas.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault()
        this.fail(new Error('WebGL context lost'))
      },
      { signal: this.cleanup.signal },
    )
    this.compile()
  }

  private compile() {
    const gl = this.gl
    const vs = gl.createShader(gl.VERTEX_SHADER)
    const fs = gl.createShader(gl.FRAGMENT_SHADER)
    const program = gl.createProgram()
    if (!vs || !fs || !program) {
      this.fail(new Error('WebGL objects could not be created'))
      return
    }
    gl.shaderSource(vs, VERTEX)
    gl.compileShader(vs)
    gl.shaderSource(fs, FRAGMENT)
    gl.compileShader(fs)
    gl.attachShader(program, vs)
    gl.attachShader(program, fs)
    gl.linkProgram(program)
    const parallel = gl.getExtension('KHR_parallel_shader_compile')
    const check = () => {
      if (this.disposed) return
      if (parallel && !gl.getProgramParameter(program, parallel.COMPLETION_STATUS_KHR)) {
        requestAnimationFrame(check)
        return
      }
      if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
        const log = gl.getShaderInfoLog(fs) || gl.getProgramInfoLog(program) || 'shader link failed'
        this.fail(new Error(log))
        return
      }
      gl.useProgram(program)
      for (const name of UNIFORMS) this.loc[name] = gl.getUniformLocation(program, name)
      gl.uniform1f(this.loc.uIridescence, 0.77)
      gl.uniform1f(this.loc.uThickness, 0.94)
      gl.uniform1f(this.loc.uDispersion, 0.018)
      gl.uniform1i(this.loc.uSteps, 56)
      gl.uniform1i(this.loc.uStepsInside, 192)
      this.texture = gl.createTexture()
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, this.texture)
      gl.pixelStorei(gl.UNPACK_ALIGNMENT, 1)
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.R8, SLICE_PX * 4, SLICE_PX * 2, 0, gl.RED, gl.UNSIGNED_BYTE, sliceAtlas())
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE)
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
      gl.uniform1i(this.loc.uSlices, 0)
      gl.uniform1f(this.loc.uScan, this.callbacks.scan ? 0.45 : 0)
      this.ready = true
      this.connect()
      this.resize()
    }
    check()
  }

  private connect() {
    const signal = this.cleanup.signal
    this.resizeObserver = new ResizeObserver(() => this.resize())
    this.resizeObserver.observe(this.canvas)
    window.addEventListener('resize', () => this.resize(), { signal })
    document.addEventListener(
      'visibilitychange',
      () => {
        this.intervals.length = 0
        if (document.hidden) this.halt()
        else this.redraw()
      },
      { signal },
    )
    this.reduce.addEventListener('change', () => this.redraw(), { signal })
    let pending = 0
    window.addEventListener(
      'mousemove',
      (e) => {
        if (this.reduce.matches || pending) return
        pending = requestAnimationFrame(() => {
          pending = 0
          const mx = (e.clientX / window.innerWidth) * 2 - 1
          const my = (e.clientY / window.innerHeight) * 2 - 1
          this.target.yaw = mx * PARALLAX_YAW
          this.target.pitch = my * PARALLAX_PITCH
          this.schedule()
        })
      },
      { passive: true, signal },
    )
    this.intersection = new IntersectionObserver(([entry]) => {
      this.visible = entry.isIntersecting
      this.intervals.length = 0
      if (this.visible) this.redraw()
      else this.halt()
    })
    this.intersection.observe(this.canvas)
  }

  /** The canvas box in device pixels; a changed box starts the governor over. */
  private resize() {
    if (this.disposed || !this.ready) return
    const dpr = window.devicePixelRatio || 1
    const rect = this.canvas.getBoundingClientRect()
    const w = Math.round(rect.width * dpr)
    const h = Math.round(rect.height * dpr)
    if (!w || !h) return
    if (this.devicePixels && this.devicePixels[0] === w && this.devicePixels[1] === h) return
    this.devicePixels = [w, h]
    this.applySize(true)
  }

  /** Sets the backing store from the device-pixel size, the budget and the governor's scale. */
  private applySize(fresh: boolean) {
    if (!this.devicePixels) return
    const [w, h] = this.devicePixels
    const dpr = window.devicePixelRatio || 1
    const budget = window.innerWidth < 960 ? PHONE_PIXEL_BUDGET : PIXEL_BUDGET
    const fit = Math.min(1, MAX_RATIO / dpr, Math.sqrt(budget / (w * h))) * this.scale
    const width = Math.max(1, Math.round(w * fit))
    const height = Math.max(1, Math.round(h * fit))
    if (width !== this.canvas.width || height !== this.canvas.height) {
      this.canvas.width = width
      this.canvas.height = height
    }
    if (fresh) {
      // a new box is a new budget: the governor starts over
      this.scale = 1
      this.samples = LIVE_SAMPLES
      this.ceiling = LIVE_SAMPLES
      this.probing = false
      this.healthy = 0
      this.intervals.length = 0
    }
    this.redraw()
  }

  private schedule() {
    if (this.raf || this.disposed || !this.ready || !this.visible || document.hidden) return
    this.raf = requestAnimationFrame(this.tick)
  }

  private redraw() {
    this.previous = 0
    this.schedule()
  }

  private halt() {
    if (this.raf) cancelAnimationFrame(this.raf)
    this.raf = 0
    this.previous = 0
  }

  private tick = (now: number) => {
    this.raf = 0
    if (this.disposed || !this.ready) return
    const dt = this.previous ? Math.min((now - this.previous) / 1000, MAX_DT) : 0
    const playing = !this.reduce.matches
    if (playing && this.previous) this.judge(now - this.previous)
    this.previous = now
    if (playing) this.state.time += dt * SPEED
    const k = this.reduce.matches ? 1 : 1 - Math.exp(-dt * EASE)
    let moving = false
    for (const key of ['yaw', 'pitch', 'zoom'] as const) {
      const gap = this.target[key] - this.state[key]
      if (Math.abs(gap) > 5e-5) {
        this.state[key] += gap * k
        moving = true
      } else {
        this.state[key] = this.target[key]
      }
    }
    const live = playing || moving
    this.draw(live ? this.samples : STILL_SAMPLES)
    if (live) this.schedule()
    else this.previous = 0
  }

  /** Lowers the rays per pixel, then the resolution, while frames run slow; tries a step back up after a smooth spell. */
  private judge(interval: number) {
    if (interval > 1000) {
      this.intervals.length = 0
      return
    }
    this.intervals.push(interval)
    if (this.intervals.length < WINDOW) return
    const fps = 1000 / (this.intervals.reduce((a, b) => a + b, 0) / this.intervals.length)
    this.intervals.length = 0
    if (fps < SLOW_FPS) {
      if (this.probing) {
        this.probing = false
        this.ceiling = this.samples / 2
      }
      if (this.samples > 1) {
        this.samples /= 2
      } else if (this.scale > 0.5) {
        this.scale *= 0.8
        this.applySize(false)
      }
      this.healthy = 0
      return
    }
    this.probing = false
    if (fps >= SMOOTH_FPS && this.samples < this.ceiling) {
      if (++this.healthy >= HEALTHY_WINDOWS) {
        this.samples *= 2
        this.probing = true
        this.healthy = 0
      }
    } else {
      this.healthy = 0
    }
  }

  private draw(samples: number) {
    const gl = this.gl
    const { width, height } = this.canvas
    gl.viewport(0, 0, width, height)
    lensMatrices(this.state.time, this.state.yaw, this.state.pitch, this.lenses)
    gl.uniformMatrix4fv(this.loc.uLenses, false, this.lenses)
    gl.uniform2f(this.loc.uResolution, width, height)
    gl.uniform1f(this.loc.uZoom, this.state.zoom)
    gl.uniform1i(this.loc.uSamples, samples)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
    if (!this.drawn) {
      this.drawn = true
      this.callbacks.onReady()
    }
  }

  private fail(error: unknown) {
    if (this.disposed) return
    this.release()
    this.callbacks.onError(error)
  }

  private release() {
    this.disposed = true
    this.halt()
    this.cleanup.abort()
    this.resizeObserver?.disconnect()
    this.intersection?.disconnect()
    if (this.texture) this.gl.deleteTexture(this.texture)
    this.texture = null
  }

  dispose() {
    if (this.disposed) return
    this.release()
    this.gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
}
