import { DataTexture, LinearFilter, LinearMipmapNearestFilter, type Material, RepeatWrapping } from 'three'

// What water, sand and rock need of chance, worked out once and kept in two small pictures that repeat without a seam. One look into a picture takes
// the place of a dozen sums for every dot of the screen, and far off it grows smooth by itself, where sums would sparkle.

const SIDE = 256
const TAU = Math.PI * 2
const h = (x: number, y: number, seed: number) => {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453
  return n - Math.floor(n)
}
const ease = (t: number) => t * t * (3 - 2 * t)
/** Smooth chance over a square of one, in so many cells each way, that goes on where it began. */
function cells(x: number, y: number, many: number, seed: number) {
  const [a, b] = [x * many, y * many]
  const [i, j] = [Math.floor(a), Math.floor(b)]
  const [s, t] = [ease(a - i), ease(b - j)]
  const at = (p: number, q: number) => h(((i + p) % many + many) % many, ((j + q) % many + many) % many, seed)
  return (at(0, 0) * (1 - s) + at(1, 0) * s) * (1 - t) + (at(0, 1) * (1 - s) + at(1, 1) * s) * t
}

/** The card reads four dots for each look: blending two sizes of a picture as well would double that, and shows nothing here. */
function picture(dot: (x: number, y: number) => readonly number[]) {
  const dots = new Uint8Array(SIDE * SIDE * 4)
  for (let j = 0; j < SIDE; j++) for (let i = 0; i < SIDE; i++) dots.set(dot(i / SIDE, j / SIDE).map((value) => Math.max(0, Math.min(255, value * 255))), (j * SIDE + i) * 4)
  const made = new DataTexture(dots, SIDE, SIDE)
  Object.assign(made, { wrapS: RepeatWrapping, wrapT: RepeatWrapping, magFilter: LinearFilter, minFilter: LinearMipmapNearestFilter, generateMipmaps: true, needsUpdate: true })
  return made
}

/** Chance twice over in 32 cells, the net of light that ripples throw on a sea floor, and blots of many sizes. */
const grain = () => picture((x, y) => {
  const [a, b] = [x + (cells(x, y, 9, 3) - 0.5) * 0.11, y + (cells(x, y, 9, 4) - 0.5) * 0.11]
  const thin = (seed: number, many: number) => Math.max(0, 1 - Math.abs(cells(a, b, many, seed) - 0.5) * 7) ** 2
  return [cells(x, y, 32, 1), cells(x, y, 32, 2), 0.72 * thin(5, 12) + 0.5 * thin(6, 17), cells(x, y, 7, 7) * 0.45 + cells(x, y, 15, 8) * 0.33 + cells(x, y, 37, 9) * 0.22]
})

/** Sand: how it slopes along the beach and up it, how high it lies, and its single grains. The ripples of the wind break off and begin anew. */
const bed = () => {
  const lie = (x: number, y: number) => {
    const wave = Math.sin(TAU * (23 * y + 1.5 * cells(x, y, 5, 11) + 0.8 * cells(x, y, 13, 12)))
    return (0.5 + 0.5 * wave) ** 1.4 * ease(Math.min(1, Math.max(0, cells(x, y, 6, 13) * 2.2 - 0.55))) * 0.55 + cells(x, y, 19, 14) * 0.6 + cells(x, y, 47, 15) * 0.3
  }
  const e = 1 / SIDE
  return picture((x, y) => {
    const n = h(x * SIDE, y * SIDE, 16)
    return [0.5 + (lie(x + e, y) - lie(x - e, y)) * 0.8, 0.5 + (lie(x, y + e) - lie(x, y - e)) * 0.8, lie(x, y) / 1.45, n > 0.994 ? 1 : n < 0.005 ? 0 : 0.35 + 0.3 * h(x * SIDE, y * SIDE, 17)]
  })
}

let kept: { uGrain: { value: DataTexture }; uBed: { value: DataTexture } } | null = null
/** The two pictures, as a finish asks for them. */
export const pictures = () => (kept ??= { uGrain: { value: grain() }, uBed: { value: bed() } })
/** Takes them off the card together with a finish that used them. Whatever asks again has them again. */
export function letGo<T extends Material>(material: T): T {
  material.addEventListener('dispose', () => { for (const { value } of Object.values(pictures())) value.dispose() })
  return material
}
/** GLSL: `look` into the first picture, `gr` for chance as smooth as the kit's `vn`, and `ss` for a word that is written a hundred times. */
export const GRAIN = '\n#define ss smoothstep\nuniform sampler2D uGrain;\n#define look(p) texture2D(uGrain,p)\n#define gr(p) look((p)*.03125).r\n'
