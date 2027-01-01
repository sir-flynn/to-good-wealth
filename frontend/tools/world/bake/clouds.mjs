// Paints over the clouds that are left in the pictures from space of a few wet islands, and over ground that came out spoilt. Only for maps
// that ask for it in sites.json.
import { KIND } from './cover.mjs'
import { blur, reader, smaller, soft } from './fields.mjs'

/** How surely each dot is cloud or its haze: paler and greyer than any ground but snow, bare rock and towns. */
export function cloudOn({ colour, cover, size }) {
  const out = new Float32Array(size * size)
  for (let i = 0; i < out.length; i++) {
    if (cover[i] === KIND.snow || cover[i] === KIND.built) continue
    const [r, g, b] = [colour[i * 3], colour[i * 3 + 1], colour[i * 3 + 2]]
    const least = Math.min(r, g, b)
    out[i] = soft(58, 105, least) * soft(0.62, 0.82, least / (Math.max(r, g, b) + 1))
  }
  return Float32Array.from(blur(out, size, 1, Math.max(1, Math.round(size / 512))), (value) => soft(0.04, 0.35, value))
}

/**
 * Puts in place of cloud the colour that the same kind of ground has near by, or else anywhere on the map. Changes `colour`. `spoilt` are
 * circles of dots, [x, y, across], where the picture itself is at fault: black, or a colour that no ground has.
 */
export function mendClouds({ colour, cover, size, spoilt = [] }) {
  const cloud = cloudOn({ colour, cover, size })
  for (const [x, y, across] of spoilt) for (let i = 0; i < cloud.length; i++) {
    cloud[i] = Math.max(cloud[i], 1 - soft(across * 0.85, across, Math.hypot((i % size) + 0.5 - x, Math.floor(i / size) + 0.5 - y)))
  }
  const few = Math.min(128, size)
  const k = size / few
  for (const kind of new Set(cover)) {
    if (kind === KIND.water || kind === KIND.none) continue // water is given its colour by the map round this one
    const clear = new Float32Array(size * size * 4)
    const all = [0, 0, 0, 0]
    for (let i = 0; i < size * size; i++) {
      if (cover[i] !== kind || cloud[i] > 0.02) continue
      for (let c = 0; c < 4; c++) all[c] += clear[i * 4 + c] = c < 3 ? colour[i * 3 + c] : 1
    }
    if (!all[3]) continue
    const near = reader(blur(smaller(clear, size, few, 4), few, 4, 5), few, few, 4)
    for (let i = 0; i < size * size; i++) {
      if (cover[i] !== kind || cloud[i] === 0) continue
      const x = ((i % size) + 0.5) / k - 0.5
      const y = (Math.floor(i / size) + 0.5) / k - 0.5
      const weight = near(x, y, 3)
      const trust = soft(0, 0.03, weight)
      for (let c = 0; c < 3; c++) {
        const usual = all[c] / all[3]
        const ground = usual + (weight > 0 ? near(x, y, c) / weight - usual : 0) * trust
        colour[i * 3 + c] = Math.round(colour[i * 3 + c] + (ground - colour[i * 3 + c]) * cloud[i])
      }
    }
  }
}
