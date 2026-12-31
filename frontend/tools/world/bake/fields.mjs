// Sums over whole pictures. Plain lists of numbers, row by row, `parts` to each dot, so that they can be tested without any picture.
export const clamp = (value, least = 0, most = 1) => Math.min(most, Math.max(least, value))
export const soft = (from, to, value) => {
  const t = clamp((value - from) / (to - from))
  return t * t * (3 - 2 * t)
}

/** From the numbers in a picture to amounts of light, and back. */
export const LIGHT = Float32Array.from({ length: 256 }, (_, i) => (i / 255 <= 0.04045 ? i / 255 / 12.92 : ((i / 255 + 0.055) / 1.055) ** 2.4))
export const toByte = (light) => {
  const v = clamp(light)
  return 255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055) + 0.5
}
export const picture = (light) => Uint8Array.from(light, toByte)
export const greys = (share) => Uint8Array.from(share, (value) => clamp(value) * 255 + 0.5)

export const chance = (x, y) => {
  const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return s - Math.floor(s)
}
/** Smooth hills and hollows from 0 to 1, about one to a unit. */
export const hills = (x, y) => {
  const i = Math.floor(x)
  const j = Math.floor(y)
  const [a, b] = [x - i, y - j]
  const [u, v] = [a * a * (3 - 2 * a), b * b * (3 - 2 * b)]
  return (chance(i, j) * (1 - u) + chance(i + 1, j) * u) * (1 - v) + (chance(i, j + 1) * (1 - u) + chance(i + 1, j + 1) * u) * v
}

/** Reads between the dots of a picture. */
export const reader = (from, width, height, parts = 1) => (x, y, k = 0) => {
  const px = clamp(x, 0, width - 1.001)
  const py = clamp(y, 0, height - 1.001)
  const [i, j] = [px | 0, py | 0]
  const [u, v] = [px - i, py - j]
  const at = (j * width + i) * parts + k
  const below = at + width * parts
  return (from[at] * (1 - u) + from[at + parts] * u) * (1 - v) + (from[below] * (1 - u) + from[below + parts] * u) * v
}

/** Averages a square picture down to `to` dots across. */
export function smaller(from, size, to, parts = 1) {
  const k = size / to
  if (k === 1) return Float32Array.from(from)
  if (!Number.isInteger(k)) throw new Error(`${size} dots do not go evenly into ${to}`)
  const out = new Float32Array(to * to * parts)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) for (let c = 0; c < parts; c++) out[(((y / k) | 0) * to + ((x / k) | 0)) * parts + c] += from[(y * size + x) * parts + c]
  for (let i = 0; i < out.length; i++) out[i] /= k * k
  return out
}

/** Two passes of a running average each way, `reach` dots to each side. */
export function blur(from, size, parts, reach) {
  let now = from
  for (let pass = 0; pass < 2; pass++) for (const [along, across] of [[1, size], [size, 1]]) {
    const next = new Float32Array(from.length)
    for (let line = 0; line < size; line++) for (let c = 0; c < parts; c++) {
      const at = (i) => (line * across + i * along) * parts + c
      let sum = 0
      let count = 0
      for (let i = 0; i < Math.min(reach, size); i++) {
        sum += now[at(i)]
        count++
      }
      for (let i = 0; i < size; i++) {
        if (i + reach < size) {
          sum += now[at(i + reach)]
          count++
        }
        if (i - reach - 1 >= 0) {
          sum -= now[at(i - reach - 1)]
          count--
        }
        next[at(i)] = sum / count
      }
    }
    now = next
  }
  return now
}

/** Takes back a little of the softness of a picture shown finer than it was taken. */
export function crisp(bytes, size, by, reach) {
  const soft_ = blur(Float32Array.from(bytes), size, 3, reach)
  for (let i = 0; i < bytes.length; i++) bytes[i] = clamp(bytes[i] + (bytes[i] - soft_[i]) * by, 0, 255)
}

/** The middle value of a list, or any other share of the way up it. */
export const rank = (list, share) => Float32Array.from(list).sort()[Math.min(list.length - 1, Math.floor(list.length * share))]
