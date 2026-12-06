// The mechanism the page draws, run for real in the browser with WebCrypto:
// a synthetic 12-image study, one AES-256-GCM key for the study, one
// ciphertext blob per image, a SHA-256 digest per blob, a Merkle root over the
// digests, a manifest digest, and the study key sealed to the recipient's
// RSA-OAEP public key. Nothing here is faked; only the study itself is drawn.

export const INSTANCES = 12
export const SIZE = 64
export const NODE_COUNT = 4
export const REPLICAS = 2

const subtle = globalThis.crypto.subtle

export interface BlobRecord {
  index: number
  iv: Uint8Array
  cipher: Uint8Array
  digest: string
}

export interface Study {
  id: string
  key: CryptoKey
  keyHex: string
  slices: Uint8Array[]
  blobs: BlobRecord[]
  levels: string[][]
  root: string
  manifest: string
  manifestDigest: string
  grantId: string
  recipient: CryptoKeyPair
  capsule: Uint8Array
  capsuleHex: string
}

export const hex = (b: Uint8Array) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('')

export function fromHex(h: string): Uint8Array {
  const out = new Uint8Array(h.length / 2)
  for (let i = 0; i < out.length; i++) out[i] = parseInt(h.slice(i * 2, i * 2 + 2), 16)
  return out
}

export async function sha256Hex(bytes: Uint8Array): Promise<string> {
  return hex(new Uint8Array(await subtle.digest('SHA-256', bytes as BufferSource)))
}

export function mulberry32(seed: number) {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/** A schematic axial slice: body, two lungs, heart in the middle slices, spine, ribs. `size` scales the drawing. */
export function makeSlice(i: number, seed: number, size = SIZE): Uint8Array {
  const px = new Uint8Array(size * size)
  const rnd = mulberry32(seed + i * 7919)
  const t = i / (INSTANCES - 1)
  const f = size / SIZE
  const cx = size / 2
  const cy = size / 2 + 2 * f
  const bulge = Math.sin(t * Math.PI)
  const rx = (24 + 4 * bulge) * f
  const ry = (18 + 3 * bulge) * f
  const lung = 0.35 + 0.65 * bulge
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (x - cx) / rx
      const dy = (y - cy) / ry
      const d = dx * dx + dy * dy
      let v = 4
      if (d <= 1) {
        v = d > 0.86 ? 96 : 122
        const lx1 = (x - (cx - 11 * f)) / (8.5 * f * lung)
        const lx2 = (x - (cx + 11 * f)) / (8.5 * f * lung)
        const ly = (y - (cy - 1 * f)) / (11 * f * lung)
        if (lx1 * lx1 + ly * ly <= 1 || lx2 * lx2 + ly * ly <= 1) v = 34
        const hx = (x - (cx - 2 * f)) / (6 * f)
        const hy = (y - (cy + 2 * f)) / (5.5 * f)
        if (t > 0.3 && t < 0.78 && hx * hx + hy * hy <= 1) v = 142
        const sx = x - cx
        const sy = y - (cy + ry - 6 * f)
        const s = sx * sx + sy * sy
        if (s <= 14 * f * f) v = 236
        else if (s <= 30 * f * f) v = 176
        if (d > 0.72 && d <= 0.86) {
          const ang = Math.atan2(y - cy, x - cx)
          if (Math.abs(Math.sin(ang * 4 + t * 3)) > 0.86) v = 214
        }
      }
      v += (rnd() - 0.5) * 16
      px[y * size + x] = Math.max(0, Math.min(255, Math.round(v)))
    }
  }
  return px
}

export async function merkleLevels(leaves: string[]): Promise<string[][]> {
  const levels = [leaves]
  let cur = leaves
  while (cur.length > 1) {
    const next: string[] = []
    for (let i = 0; i < cur.length; i += 2) {
      const l = cur[i]
      const r = cur[i + 1] ?? cur[i]
      next.push(await sha256Hex(fromHex(l + r)))
    }
    levels.push(next)
    cur = next
  }
  return levels
}

/** A DICOM-style UID in the 2.25 (UUID-derived) form. */
function makeStudyUid(): string {
  const bytes = crypto.getRandomValues(new Uint8Array(16))
  let n = 0n
  for (const b of bytes) n = (n << 8n) | BigInt(b)
  return '2.25.' + n.toString()
}

export async function buildStudy(seed = Date.now() % 1_000_000): Promise<Study> {
  const slices = Array.from({ length: INSTANCES }, (_, i) => makeSlice(i, seed))
  const recipientPromise = subtle.generateKey(
    { name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256' },
    true,
    ['wrapKey', 'unwrapKey'],
  )
  const key = await subtle.generateKey({ name: 'AES-GCM', length: 256 }, true, ['encrypt', 'decrypt'])
  const keyHex = hex(new Uint8Array(await subtle.exportKey('raw', key)))
  const blobs: BlobRecord[] = []
  for (let i = 0; i < slices.length; i++) {
    const iv = crypto.getRandomValues(new Uint8Array(12))
    const cipher = new Uint8Array(await subtle.encrypt({ name: 'AES-GCM', iv }, key, slices[i] as BufferSource))
    blobs.push({ index: i, iv, cipher, digest: await sha256Hex(cipher) })
  }
  const levels = await merkleLevels(blobs.map((b) => b.digest))
  const root = levels[levels.length - 1][0]
  const id = makeStudyUid()
  const manifest = JSON.stringify({
    study: id,
    version: 1,
    root,
    instances: blobs.map((b) => ({ i: b.index, digest: b.digest, iv: hex(b.iv), size: b.cipher.length })),
  })
  const manifestDigest = await sha256Hex(new TextEncoder().encode(manifest))
  const grantId = (await sha256Hex(new TextEncoder().encode(root + ':hospital-b'))).slice(0, 32)
  const recipient = await recipientPromise
  const capsule = new Uint8Array(await subtle.wrapKey('raw', key, recipient.publicKey, { name: 'RSA-OAEP' }))
  return {
    id,
    key,
    keyHex,
    slices,
    blobs,
    levels,
    root,
    manifest,
    manifestDigest,
    grantId,
    recipient,
    capsule,
    capsuleHex: hex(capsule),
  }
}

/** The same blob with one byte changed, the way a damaged copy on a node would look. */
export function flipByte(cipher: Uint8Array, at = 100): Uint8Array {
  const copy = new Uint8Array(cipher)
  copy[at] ^= 0x01
  return copy
}

export interface Corruption {
  blob: number
  node: number
}

export type Retrieval =
  | { ok: true; slices: Uint8Array[]; served: number[]; rejected: Corruption[] }
  | { ok: false; reason: 'revoked' }
  | { ok: false; reason: 'missing'; blobs: number[]; rejected: Corruption[] }

/**
 * What Hospital B does: for every blob, fetch a copy from a live node, check
 * its digest against the manifest, fall back to the next copy if it fails;
 * then open the capsule with its private key and decrypt on its own side.
 */
export async function retrieve(
  study: Study,
  holders: number[][],
  corrupt: Corruption | null,
  revoked: boolean,
): Promise<Retrieval> {
  if (revoked) return { ok: false, reason: 'revoked' }
  const served: number[] = []
  const rejected: Corruption[] = []
  const missing: number[] = []
  for (let i = 0; i < INSTANCES; i++) {
    let got = -1
    for (const n of holders[i]) {
      const damaged = corrupt !== null && corrupt.blob === i && corrupt.node === n
      const bytes = damaged ? flipByte(study.blobs[i].cipher) : study.blobs[i].cipher
      if ((await sha256Hex(bytes)) === study.blobs[i].digest) {
        got = n
        break
      }
      rejected.push({ blob: i, node: n })
    }
    if (got < 0) missing.push(i)
    served[i] = got
  }
  if (missing.length) return { ok: false, reason: 'missing', blobs: missing, rejected }
  const key = await subtle.unwrapKey(
    'raw',
    study.capsule as BufferSource,
    study.recipient.privateKey,
    { name: 'RSA-OAEP' },
    { name: 'AES-GCM' },
    false,
    ['decrypt'],
  )
  const slices: Uint8Array[] = []
  for (const b of study.blobs) {
    slices.push(new Uint8Array(await subtle.decrypt({ name: 'AES-GCM', iv: b.iv as BufferSource }, key, b.cipher as BufferSource)))
  }
  return { ok: true, slices, served, rejected }
}
