import { act, createRoot, extend, type ReconcilerRoot } from '@react-three/fiber'
import { BoxGeometry, Mesh, MeshStandardMaterial, Scene, Texture, type Object3D, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { skyLight } from '../environment/SkyLight'
import { LostContext } from '../settings/LostContext'
import { makeLevel, useSettings } from '../settings/store'
import { gate } from './change/newcomers'
import { Understudy, understudy } from './change/understudy'
import { ShaderWarmth } from './ShaderWarmth'
import { PRESETS } from '../settings/presets'
import { useBoard } from './store'

vi.hoisted(() => Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true }))
vi.mock('../models/dreams/load/standIn', () => ({ dreamStandIn: () => ({ models: new Scene(), dispose() {} }) }))
vi.mock('./cardDone', () => ({ cardDone: async () => {} }))
extend({ Mesh })

interface Program { name: string; program: object; isReady: () => boolean; getUniforms: () => void }

/** As much of a renderer as it takes, with one shader for each material. The card says of some that they are not ready. */
function card() {
  const canvas = Object.assign(new EventTarget(), { style: {} }) as unknown as HTMLCanvasElement
  const context = { lost: false, isContextLost: () => context.lost, getContextAttributes: () => ({}), fenceSync: () => null }
  const [stuck, drawn, asked]: [Set<string>, string[], string[]] = [new Set(), [], []]
  const fresh = () => {
    const of = new Map<object, { programs: Map<string, Program>; currentProgram?: Program }>()
    return { get(material: object) { if (!of.has(material)) of.set(material, { programs: new Map() }); return of.get(material)! } }
  }
  const info = { programs: [] as Program[] }
  const gl = {
    domElement: canvas, info, properties: fresh(), shadowMap: {}, xr: { addEventListener() {}, removeEventListener() {} }, toneMappingExposure: 1,
    getContext: () => context, getContextAttributes: () => ({}), getRenderTarget: () => null, setRenderTarget() {}, setPixelRatio() {}, setSize() {}, dispose() {}, initTexture: vi.fn(),
    compile(what: Object3D) {
      what.traverse((each) => {
        const { material } = each as Mesh<BoxGeometry, MeshStandardMaterial>
        if (!material) return
        const { programs } = gl.properties.get(material)
        if (programs.size) return
        const program = { name: material.name, program: {}, isReady: () => !context.lost && !stuck.has(material.name), getUniforms() { asked.push(material.name); made.onAsked() } }
        programs.set('', program)
        info.programs.push(program)
      })
    },
    render(what: Object3D) { for (const each of what.children as Mesh<BoxGeometry, MeshStandardMaterial>[]) drawn.push(each.material.name) },
  }
  const made = {
    onAsked: () => {}, gl: gl as unknown as WebGLRenderer, context, stuck, drawn, asked,
    lose() { context.lost = true; canvas.dispatchEvent(new Event('webglcontextlost')) },
    restore() { context.lost = false; gl.properties = fresh(); info.programs = []; canvas.dispatchEvent(new Event('webglcontextrestored')) },
  }
  return made
}

const stone = { geometry: new BoxGeometry(), material: new MeshStandardMaterial({ name: 'stone', map: new Texture({}) }) }
const glass = { geometry: new BoxGeometry(), material: new MeshStandardMaterial({ name: 'glass' }) }
let at: ReturnType<typeof card>
let root: ReconcilerRoot<HTMLCanvasElement>
let scene: Scene
const held = { current: true }
const hold = (holding: boolean) => {
  held.current = holding
  if (!holding && !at.context.lost) useBoard.setState({ picture: 'drawn' }) // as GameCanvas has it
}
const pass = (ms: number) => act(async () => { await vi.advanceTimersByTimeAsync(ms) })
const shown = () => useSettings.getState().shownQuality

async function open(sky = true) {
  root = createRoot(at.gl.domElement)
  await root.configure({ gl: at.gl, frameloop: 'never', dpr: 1, size: { width: 10, height: 10, top: 0, left: 0 }, onCreated: (state) => { if (sky) state.scene.environment = new Texture() } })
  await act(async () => {
    scene = root.render(<><mesh {...stone} /><mesh {...glass} /><ShaderWarmth onHold={hold} /><LostContext held={held} /></>).getState().scene
  })
}
/** Has the scene made for another level, as LevelGate does. */
const change = (level: 'medium' | 'high') => act(async () => {
  understudy.now ??= new Understudy(at.gl, scene, PRESETS[shown()])
  makeLevel(level)
})

beforeEach(() => {
  vi.useFakeTimers()
  vi.spyOn(console, 'warn').mockImplementation(() => {})
  at = card()
  glass.material = new MeshStandardMaterial({ name: 'glass' })
  held.current = true
  skyLight.failed = false
  useBoard.setState({ picture: 'loading' })
  useSettings.setState({ activeQuality: 'low', drawnQuality: 'low', shownQuality: 'low' })
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.useRealTimers()
  vi.restoreAllMocks()
})

it('shows the first picture once everything is ready', async () => {
  await open()
  await pass(2000)
  expect([held.current, useBoard.getState().picture]).toEqual([false, 'drawn'])
  expect(at.drawn.toSorted()).toEqual(['glass', 'stone'])
})

it('shows the first picture after a while, though one shader is never ready', async () => {
  at.stuck.add('glass')
  await open()
  await pass(10_000)
  expect(held.current).toBe(true)
  await pass(30_000)
  expect([held.current, useBoard.getState().picture]).toEqual([false, 'drawn'])
  expect(at.asked).not.toContain('glass')
})

it('shows another level after a while, though one of its shaders is never ready, and keeps nobody waiting at the gate', async () => {
  await open()
  await pass(2000)
  at.stuck.add('new')
  await change('medium')
  await act(async () => { glass.material = new MeshStandardMaterial({ name: 'new' }); root.render(<><mesh {...stone} /><mesh {...glass} /><ShaderWarmth onHold={hold} /><LostContext held={held} /><mesh geometry={new BoxGeometry()} material={new MeshStandardMaterial({ name: 'stone too' })} /></>) })
  at.drawn.length = 0
  await pass(10_000)
  expect([shown(), understudy.now !== null]).toEqual(['low', true]) // the old one goes on meanwhile
  await pass(10_000) // and is not waited for once more
  expect(at.drawn).toEqual(['stone too']) // whatever is ready is handed over all the same
  expect([shown(), understudy.now]).toEqual(['medium', null])
  gate.now!.look()
  scene.traverse((each) => expect(each.layers.mask).toBe(1))
})

it('has whoever joined after the last look pass the gate', async () => {
  const late = new Mesh(new BoxGeometry(), new MeshStandardMaterial({ name: 'late' }))
  at.onAsked = () => { if (at.asked.length === 3) scene.add(late) } // while the shaders of all others are met for the second time
  await open()
  await pass(2000)
  expect([held.current, late.parent]).toEqual([false, scene])
  at.stuck.add('late')
  gate.now!.look()
  expect(late.layers.mask).toBe(0)
  await pass(20_000)
  expect(late.layers.mask).toBe(1)
})

it('does not wait for a sky whose light cannot be made', async () => {
  await open(false)
  await pass(3000)
  expect(held.current).toBe(true)
  skyLight.failed = true
  await pass(500)
  expect(held.current).toBe(false)
})

it('says that the picture is there only once the card is back, also when the level has changed meanwhile', async () => {
  await open()
  await pass(2000)
  at.lose()
  await change('medium')
  await pass(3000)
  expect([shown(), useBoard.getState().picture]).toEqual(['medium', 'failed'])
  await act(async () => at.restore())
  expect(useBoard.getState().picture).toBe('drawn')
})

it('ends its waiting when the card gives up before the first picture', async () => {
  at.stuck.add('glass')
  await open()
  await pass(100)
  at.lose()
  await pass(100)
  expect([held.current, useBoard.getState().picture]).toEqual([false, 'loading'])
  await act(async () => at.restore())
  expect(useBoard.getState().picture).toBe('drawn')
})

it('hands everything over once more to a card that has come back, as nothing was left on it', async () => {
  await open()
  await pass(2000)
  at.drawn.length = 0
  await change('medium')
  await pass(3000)
  expect([shown(), at.drawn]).toEqual(['medium', []])
  expect(at.gl.initTexture).toHaveBeenCalledOnce()
  at.lose()
  await act(async () => at.restore())
  await change('high')
  await pass(3000)
  expect(shown()).toBe('high')
  expect(at.drawn.toSorted()).toEqual(['glass', 'stone'])
  expect(at.gl.initTexture).toHaveBeenCalledTimes(2)
})
