import { act, createRoot, extend, type ReconcilerRoot } from '@react-three/fiber'
import { BufferGeometry, Group, Mesh, type Scene, type WebGLRenderer } from 'three'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { Understudy } from '../../../scene/change/understudy'
import { makeLevel } from '../../../settings/store'
import { PRESETS } from '../../../settings/presets'
import { buildModel } from '../../sculpt/model'
import { buildPlinth } from '../../dreams/load/plinth'
import type { RoomsGeometry } from './build'
import { Rooms } from './Rooms'
import type { Making } from './setting'

const orders = vi.hoisted(() => {
  Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true })
  return new Map<string, (rooms: unknown) => void>()
})
vi.mock('../../dreams/load/workshop', () => ({ furnish: (making: Making) => new Promise((deliver) => { orders.set(making, deliver) }) }))
vi.mock('../../fire/Fire', () => ({ Flames: () => null }))

extend({ Group, Mesh })
const furnished = (): RoomsGeometry => ({ inside: new BufferGeometry(), outside: new BufferGeometry(), glass: new BufferGeometry() })
const house = buildModel(buildPlinth, 'low')
let root: ReconcilerRoot<HTMLCanvasElement>
let scene: Scene
const gl = { toneMappingExposure: 1, render() {}, setPixelRatio() {}, setSize() {}, dispose() {}, xr: { addEventListener() {}, removeEventListener() {} }, shadowMap: {} } as unknown as WebGLRenderer
const deliver = (making: Making, rooms: RoomsGeometry) => act(async () => orders.get(making)!(rooms))
const shapesIn = (stage: { children: unknown[] }) => (stage.children as Mesh[]).filter((each) => each.isMesh && each.visible).map(({ geometry }) => geometry)

beforeEach(async () => {
  vi.stubGlobal('window', new EventTarget())
  const page = Object.assign(new EventTarget(), { style: {} }) as unknown as HTMLCanvasElement
  Object.assign(gl, { domElement: page })
  root = createRoot(page)
  await root.configure({ gl, frameloop: 'never', dpr: 1, size: { width: 10, height: 10, top: 0, left: 0 } })
  await act(async () => { makeLevel('medium') })
  await act(async () => { scene = root.render(<Rooms house={house} near={false} />).getState().scene })
})
afterEach(async () => {
  await act(async () => root.unmount())
  vi.unstubAllGlobals()
})

it('leaves the last level its own rooms while those of the next arrive, as their frames belong to another house', async () => {
  const [soft, fine] = [furnished(), furnished()]
  await deliver('soft', soft)
  const last = new Understudy(gl, scene, PRESETS.medium)
  await act(async () => { makeLevel('high') })
  last.settle()
  await deliver('fine', fine)
  const live: unknown[] = []
  scene.traverse((each) => { if ((each as Mesh).isMesh && each.visible) live.push((each as Mesh).geometry) })
  expect(live).toEqual([fine.inside, fine.outside, fine.glass])
  last.paint((stage) => expect(shapesIn(stage)).toEqual([soft.inside, soft.outside, soft.glass]))
  last.end()
})
