import { AgXToneMapping, PCFShadowMap, WebGLRenderer } from 'three'
import { nextTask } from '../../src/scene/compile'
import { fetched, fetchFinish, finishes } from '../../src/scene/effects/finishing'
import { DinnerScene } from '../../src/scene/skyDinner/DinnerScene'
import { LEVELS } from '../../src/scene/skyDinner/levels'
import { type Shot, shotAt } from '../../src/scene/skyDinner/plan'
import type { Level } from '../../src/settings/levels'
import { PRESETS } from '../../src/settings/presets'

export interface Wanted { level: Level; second: number; width: number; height: number; cover?: [top: number, right: number, bottom: number, left: number]; shot?: Shot; time?: number; frames?: number }
export interface Drawn { picture: string; triangles: number; calls: number; made: number; ms: number }
declare global { interface Window { dinner: (wanted: Wanted) => Promise<Drawn>; leave: () => { geometries: number; textures: number; programs: number } } }

let gl: WebGLRenderer | null = null
let here: { level: Level; scene: DinnerScene; finish: ReturnType<NonNullable<typeof fetched.compose>> | null; made: number } | null = null

window.leave = () => {
  here?.finish?.dispose()
  here?.scene.dispose()
  here = null
  return { ...gl!.info.memory, programs: gl!.info.programs!.length }
}

window.dinner = async ({ level, second, width, height, cover, shot, time = second, frames = 2 }) => {
  if (!gl) {
    gl = new WebGLRenderer({ antialias: level === 'low', preserveDrawingBuffer: true, powerPreference: 'high-performance' })
    Object.assign(gl, { toneMapping: AgXToneMapping, toneMappingExposure: 1.8 })
    gl.info.autoReset = false
    document.body.append(gl.domElement)
  }
  gl.setSize(width, height)
  if (here?.level !== level) {
    window.leave()
    Object.assign(gl.shadowMap, { enabled: LEVELS[level].shadows > 0, type: PCFShadowMap })
    const preset = { ...PRESETS[level], lighting: 'full' as const }
    await fetchFinish(preset)
    const began = performance.now()
    const scene = await DinnerScene.make(LEVELS[level], nextTask)
    here = { level, scene, finish: finishes(preset) ? fetched.compose!(gl, scene.scene, scene.camera, preset) : null, made: performance.now() - began }
    here.finish?.resize(width, height, 1, 1)
  }
  const { scene, finish, made } = here
  finish?.resize(width, height, 1, 1)
  scene.live(time)
  const tall = Math.min(1, Math.max(0, (1.35 - width / height) / 0.6))
  scene.look(shot ?? shotAt(second, tall), width, height, cover ? { top: cover[0], right: cover[1], bottom: cover[2], left: cover[3] } : null)
  const dot = new Uint8Array(4)
  const draw = () => {
    gl!.info.reset()
    gl!.setRenderTarget(null)
    if (finish) finish.draw(scene.scene, 1 / 60)
    else gl!.render(scene.scene, scene.camera)
  }
  draw()
  const wait = () => gl!.getContext().readPixels(0, 0, 1, 1, 6408, 5121, dot) // the card has to be done with a picture before the next is timed
  wait()
  const from = performance.now()
  for (let i = 0; i < frames; i++) draw()
  wait()
  const { triangles, calls } = gl.info.render
  return { picture: gl.domElement.toDataURL('image/png'), triangles, calls, made, ms: (performance.now() - from) / frames }
}
