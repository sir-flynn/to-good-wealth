import type { Level, Quality } from './levels'

export interface Device {
  renderer: string // GPU name, empty when the browser hides it
  cores: number
  memory: number // GB, 0 when unknown
  touch: boolean
  pixels: number // physical pixels on screen
}

const SOFTWARE = /swiftshader|llvmpipe|software|basic render/i
const STRONG = /\b(rtx|radeon (rx|pro)|arc\(?(tm)?\)? [ab]\d|m\d+ (pro|max|ultra)|quadro|gtx 1[06][678]0)/i
/** Cards with the room for the highest level: roughly an RTX 3070 and anything quicker, but few of their laptop namesakes. */
const POWERFUL = /\brtx (30[789]0|40[789]0|50[6789]0)(?!.{0,12}laptop)|\brtx (40|50)[89]0|radeon(\(tm\)|™)? rx (6[89]|7[89]|90)\d0\b|\bm\d+ (max|ultra)\b/i
const WEAK = /mali-(4|t|g3|g5[12])|adreno.{0,5} ?[3-5]\d\d|powervr|intel.{0,12} (hd|uhd) graphics|videocore/i
const INTEGRATED = /intel|radeon(\(tm\)|™)? (vega|graphics|\d{3}m)|vega \d/i
const FOUR_K = 3840 * 2160

/** Drawing on the processor, where smoothing edges costs half as much again. */
export const drawsInSoftware = () => SOFTWARE.test(rendererName())

/** The strongest graphics chip in a laptop is also the hottest, so only somebody who chose the top level gets it asked for. */
export const chipFor = (chosen: Quality): WebGLPowerPreference => (chosen === 'ultra' ? 'high-performance' : 'default')

/** A sensible place for Auto to start; measured frame time corrects it from there. */
export function guessLevel(device: Device): Level {
  const { renderer, cores, memory, touch, pixels } = device
  if (SOFTWARE.test(renderer) || WEAK.test(renderer)) return 'low'
  if ((cores > 0 && cores <= 2) || (memory > 0 && memory <= 2)) return 'low'
  if (touch) return 'medium'
  if (STRONG.test(renderer)) return 'high'
  if (INTEGRATED.test(renderer)) return 'medium'
  if (cores >= 8 && pixels < FOUR_K) return 'high'
  return 'medium'
}

/** Phones and tablets share a few gigabytes between everything, and close a page that asks for too much of it. */
export const isCramped = ({ touch, memory }: Pick<Device, 'touch' | 'memory'>) => touch || (memory > 0 && memory <= 4)

/** The highest level Auto may climb to: Ultra is for those who ask for it, or whose graphics card is known to manage it. */
export const highestLevel = (renderer: string): Level => (POWERFUL.test(renderer) ? 'ultra' : 'high')

let known: string | undefined
/** Asked once: it takes a canvas of its own, and the card stays the same. */
const rendererName = () => (known ??= askRenderer())

function askRenderer(): string {
  const gl = globalThis.document?.createElement('canvas').getContext('webgl2')
  if (!gl) return ''
  const info = gl.getExtension('WEBGL_debug_renderer_info')
  const name = String(gl.getParameter(info ? info.UNMASKED_RENDERER_WEBGL : gl.RENDERER) ?? '')
  gl.getExtension('WEBGL_lose_context')?.loseContext()
  return name
}

export function readDevice(): Device {
  return {
    renderer: rendererName(),
    cores: navigator.hardwareConcurrency ?? 0,
    memory: (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 0,
    touch: matchMedia('(pointer: coarse)').matches,
    pixels: screen.width * screen.height * devicePixelRatio ** 2,
  }
}
