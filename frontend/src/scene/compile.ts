import { type Camera, type Object3D, type Scene, type WebGLRenderer, WebGLRenderTarget } from 'three'
import type { Preset } from '../settings/presets'
import { inLook } from './change/look'
import { patience, whilePatient } from './patience'

/** Stands in for whichever render target something will be drawn to. */
export const elsewhere = new WebGLRenderTarget(1, 1)

export const nextTask = () => new Promise(resolve => setTimeout(resolve))

/**
 * The level that is being made ready, whose shadows and water any shader asked for now will be drawn with. It goes `gently` while another is
 * still drawn: many shaders at once leave the processor nothing for the picture.
 */
export const coming: { look: Preset | null; gently: boolean } = { look: null, gently: false }
let last: Promise<unknown> = Promise.resolve()

/** Asks the graphics card for the shaders of everything in a scene, and does not wait for them. See `compileFor`. */
export function askFor(target: WebGLRenderTarget | null, gl: WebGLRenderer, what: Object3D, camera: Camera, joins: Scene | null = null) {
  const before = gl.getRenderTarget()
  gl.setRenderTarget(target)
  gl.compile(what, camera, joins)
  gl.setRenderTarget(before)
}

/**
 * Prepares the shaders for everything in a scene without holding up the page. They differ between the screen and a render
 * target, so say which it will be drawn to. Something on its own also needs the scene whose lights it will join. It settles at the latest when
 * nobody would wait any longer, and at once if the graphics card gives up. What is not `wanted` any more when its turn comes is never begun.
 */
export function compileFor(target: WebGLRenderTarget | null, gl: WebGLRenderer, what: Object3D, camera: Camera, joins: Scene | null = null, wanted = () => true): Promise<void> {
  const compile = () => {
    const before = gl.getRenderTarget()
    gl.setRenderTarget(target)
    const compiled = gl.compileAsync(what, camera, joins)
    gl.setRenderTarget(before)
    return compiled
  }
  const ask = async () => {
    if (wanted()) await whilePatient(coming.look ? inLook(gl, coming.look, compile) : compile(), patience(gl))
  }
  if (!coming.gently) return ask()
  const mine = last.then(ask) // one after the other
  last = mine.catch(() => {})
  return mine
}
