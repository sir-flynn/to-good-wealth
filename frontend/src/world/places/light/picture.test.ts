import { Fog, InstancedMesh, type Material, Mesh, MeshBasicMaterial, type Object3D, PerspectiveCamera, PlaneGeometry, Scene, type ShaderMaterial, type Texture, Vector4, type WebGLRenderer, type WebGLRenderTarget } from 'three'
import { beforeEach, describe, expect, it } from 'vitest'
import { createFinishes } from '../kit/finishes'
import { loose } from '../kit/finishes/patch'
import { createCorners, LOOSE } from './corners'
import { createMirror, mirrors, mirrorsIn, targetBytes } from './mirror'
import { drawPicture, FAR_OFF } from './picture'

const WATER = 0.02
let corners: ReturnType<typeof createCorners>
let mirror: ReturnType<typeof createMirror>
let scene: Scene
let water: Mesh
let wall: Mesh
let camera: PerspectiveCamera
/** Each picture, with what it was drawn to and the shade of corners that its walls carried. */
let drawn: { of: Object3D; onto: WebGLRenderTarget | null; shade: Texture; water: boolean; wall: boolean; overridden: boolean }[]
let compiled: { onto: WebGLRenderTarget | null; of: Mesh; fog: boolean }[]
let gl: WebGLRenderer
let target: WebGLRenderTarget | null

const mesh = (finish: string) => {
  const made = new Mesh(new PlaneGeometry(8, 8).rotateX(-Math.PI / 2), new MeshBasicMaterial())
  made.userData.finish = finish
  scene.add(made)
  return made
}
beforeEach(() => {
  scene = new Scene()
  scene.fog = new Fog(0)
  water = mesh('pond')
  water.position.y = WATER
  wall = mesh('painted')
  scene.updateMatrixWorld()
  camera = new PerspectiveCamera(40, 1.5, 0.1, 2600)
  camera.position.set(0, 1, 12)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  corners = createCorners()
  mirror = createMirror(64, WATER)
  drawn = []
  compiled = []
  target = null
  gl = {
    getRenderTarget: () => target, setRenderTarget(to: WebGLRenderTarget | null) { target = to }, getCurrentViewport: (to: Vector4) => to.set(0, 0, 60, 40), clear() {},
    render(of: Scene) { drawn.push({ of, onto: target, shade: corners.shade.value, water: water.visible, wall: wall.visible, overridden: Boolean(of.overrideMaterial) }) },
    compileAsync: async (of: Scene) => { compiled.push({ onto: target, of: of.children[0] as Mesh, fog: Boolean(of.fog) }) },
  } as unknown as WebGLRenderer
})
const draw = (left: number) => drawPicture(gl, { scene, meshes: [water, wall], others: [], corners, mirror }, camera, left)
const white = (shade: Texture) => (shade.image as { data?: Uint8Array }).data?.[0] === 255

it('draws what the water mirrors first, without any shade in its corners, then finds them, and then the picture', () => {
  for (const time of ['the first', 'the next']) {
    drawn = []
    draw(60)
    const ofPlace = drawn.filter(({ of }) => of === scene)
    expect(ofPlace.map(({ onto, overridden }) => [onto === null, overridden]), time).toEqual([[false, false], [false, true], [true, false]])
    const [mirrored, , shown] = ofPlace
    expect([mirrored.water, white(mirrored.shade)], time).toEqual([false, true]) // not the shade of the last picture, either
    expect([shown.water, white(shown.shade)], time).toEqual([true, false])
    expect(drawn).toHaveLength(5)
  }
})

it('draws the place once from far off, as if it had no corners', () => {
  draw(60)
  drawn = []
  draw(FAR_OFF + 1)
  expect(drawn.map(({ of, onto, shade }) => [of === scene, onto, white(shade)])).toEqual([[true, null, true]])
})

it('leaves the mirror alone unless water that lies as high is near and in the picture', () => {
  const sees = () => mirror.isSeen([water, wall], camera)
  expect(sees()).toBe(true)
  const turn = (x: number, y: number, z: number) => { camera.lookAt(x, y, z); camera.updateMatrixWorld() }
  turn(0, 1, 40)
  expect(sees()).toBe(false)
  turn(0, 0, 0)
  water.visible = false
  expect(sees()).toBe(false)
  water.visible = true
  camera.position.set(0, WATER - 0.01, 12)
  turn(0, 0, 0)
  expect(sees()).toBe(false)
  camera.position.set(0, 30, 90)
  turn(0, 0, 0)
  expect(sees()).toBe(false)
  for (const [finish, y] of [['lagoon', 1], ['painted', WATER]] as const) { // too high, and no water
    const other = mesh(finish)
    other.position.y = y
    scene.updateMatrixWorld()
    camera.position.set(0, 2, 12)
    turn(0, 0, 0)
    expect(mirror.isSeen([other], camera), finish).toBe(false)
  }
})

it('looks up at the place from under the water, as far below it as the camera is above', () => {
  mirror.draw(gl, scene, [water, wall], camera)
  const { elements: e } = mirror.reflection.uMirrorAt.value
  // a spot on the water is at the same place of both pictures, turned over
  const at = new Vector4(1, WATER, 2, 1)
  const [seen, own] = [at.clone().applyMatrix4(mirror.reflection.uMirrorAt.value), at.clone().applyMatrix4(camera.matrixWorldInverse).applyMatrix4(camera.projectionMatrix)]
  expect(seen.y / seen.w).toBeCloseTo(0.5 - own.y / own.w / 2, 3)
  expect([...e].every(Number.isFinite)).toBe(true)
  wall.userData.spare = 'detail'
  mirror.draw(gl, scene, [water, wall], camera)
  expect(drawn.map(({ wall: there }) => there)).toEqual([true, false]) // nobody misses what is small
  expect(wall.visible).toBe(true)
  expect(water.visible).toBe(true)
})

it('hides what is too loose to darken a corner, and shows it again even if the card gives up', () => {
  const visible: boolean[] = []
  gl.render = () => { visible.push(water.visible, wall.visible); throw new Error('lost') }
  expect(() => corners.find(gl, scene, [water, wall], camera, [])).toThrow('lost')
  expect(visible).toEqual([false, true])
  expect([water.visible, wall.visible, scene.overrideMaterial, target]).toEqual([true, true, null, null])
})

it('leaves out what a place marks as loose itself, by whatever name', () => {
  const visible: boolean[] = []
  const fern = mesh('fern')
  gl.render = () => { visible.push(fern.visible) }
  corners.find(gl, scene, [fern, wall], camera, [])
  loose(fern.material as Material)
  corners.find(gl, scene, [fern, wall], camera, [])
  expect([visible[0], visible[3]]).toEqual([true, false])
  expect(fern.visible).toBe(true)
})

it('has every shader of its own made beforehand, for what it will draw to', async () => {
  await corners.ready(gl, scene)
  draw(60)
  const into = new Map(drawn.filter(({ of }) => of !== scene).map(({ of, onto }) => [onto, (of.children[0] as Mesh<PlaneGeometry, ShaderMaterial>)]))
  const plain = compiled.filter(({ fog }) => fog)
  expect(plain.map(({ of }) => (of instanceof InstancedMesh ? (of.instanceColor ? 'coloured' : 'many') : 'one')).sort()).toEqual(['coloured', 'many', 'one'])
  for (const { onto } of plain) expect(onto).toBe(drawn.find(({ overridden }) => overridden)!.onto)
  const others = compiled.filter(({ fog }) => !fog)
  expect(others.map(({ onto }) => onto)).toEqual([...into.keys()])
  expect(target).toBeNull()
})

it('names finishes that there are', () => {
  const square = { x: 0, z: 0, span: 1 }
  const map = { look: water.material as never, lie: water.material as never, half: 1, steep: 1, about: { x: 0, z: 0, step: [1, 0, 0, 1] as [number, number, number, number] } }
  const finishes = createFinishes(null as never, [map, map, map], { near: null as never, far: null as never, nearSquare: square, farSquare: square, middle: [0, 0] })
  for (const name of LOOSE) expect(() => finishes.of(name), name).not.toThrow()
})

describe('a lake that is a true mirror', () => {
  const lakeOf = () => {
    const lake = mesh('lake')
    lake.position.y = WATER
    scene.updateMatrixWorld()
    const own = createMirror(64, WATER, { lake: true })
    mirrors(lake.material as Material, own)
    return { lake, own, show: (left: number) => drawPicture(gl, { scene, meshes: [lake, wall], others: [], corners, mirror: null, lakes: mirrorsIn([lake, wall]) }, camera, left) }
  }
  const look = (from: [number, number, number], at: [number, number, number]) => { camera.position.set(...from); camera.lookAt(...at); camera.updateMatrixWorld() }

  it('is drawn before the corners of the picture are found, as they belong to another camera', () => {
    const { own, lake, show } = lakeOf()
    water.visible = false
    show(60)
    show(60) // when the shade of the last picture is there to be taken for its own
    const ofPlace = drawn.filter(({ of }) => of === scene)
    expect(ofPlace.map(({ onto, overridden }) => [onto === null, overridden])).toEqual([[false, false], [false, true], [true, false], [false, false], [false, true], [true, false]])
    for (const i of [0, 3]) expect([white(ofPlace[i].shade), ofPlace[i].onto]).toEqual([true, (own.reflection.uMirror.value as Texture).renderTarget])
    expect(white(ofPlace[5].shade)).toBe(false)
    expect(lake.visible).toBe(true)
  })

  it('is left alone behind the camera, under it and kilometres away, and fades on the way', () => {
    const { own, lake, show } = lakeOf()
    water.visible = false
    const count = () => { drawn = []; show(60); return drawn.filter(({ of, onto, overridden }) => of === scene && onto && !overridden).length }
    expect([count(), own.near.value]).toEqual([1, 1])
    look([0, 1, 12], [0, 1, 40])
    expect(count()).toBe(0)
    look([0, WATER - 0.01, 12], [0, 0, 0])
    expect(count()).toBe(0)
    look([0, 100, 20], [0, 0, 0])
    expect(count()).toBe(1)
    expect(own.near.value).toBeGreaterThan(0)
    expect(own.near.value).toBeLessThan(1)
    look([0, 130, 20], [0, 0, 0])
    expect([count(), own.near.value]).toEqual([0, 0])
    look([0, 1, 12], [0, 0, 0])
    lake.visible = false
    expect(count()).toBe(0)
  })

  it('shows itself alone, and leaves out what its parts say', () => {
    const { own, lake, show } = lakeOf()
    expect(mirrorsIn([lake, water, wall, lake])).toEqual([own])
    lake.visible = false // only a pond of the usual kind is left
    expect(own.isSeen([lake, water], camera)).toBe(false)
    lake.visible = true
    show(60)
    wall.userData.unmirrored = true
    show(60)
    expect(drawn.filter(({ of, onto, overridden }) => of === scene && onto && !overridden).map(({ wall: there }) => there)).toEqual([true, false])
    expect(wall.visible).toBe(true)
  })

  it('draws only the strip that it can show, each spot still where the water looks for it', () => {
    const { own, lake } = lakeOf()
    own.draw(gl, scene, [lake], camera)
    const over = new Vector4(1, 1, -6, 1) // a tree top on the far shore, and where it is seen in still water
    const seen = over.clone().applyMatrix4(own.reflection.uMirrorAt.value)
    mirror.draw(gl, scene, [lake], camera)
    const whole = over.clone().applyMatrix4(mirror.reflection.uMirrorAt.value)
    expect(seen.x / seen.w).toBeCloseTo(whole.x / whole.w, 5)
    expect([seen.y / seen.w > 0, seen.y / seen.w < 1]).toEqual([true, true])
  })
})

it('says how much of the card it takes, with its smoothing and its depths', () => {
  expect(targetBytes({ width: 10, height: 5, samples: 0, depthBuffer: false })).toBe(200)
  expect(createMirror(64, 0).bytes).toBe(64 * 32 * (4 + 4) * 5)
  expect(createMirror(64, 0, { lake: true }).bytes).toBe(64 * 32 * 8)
  const before = corners.bytes
  draw(60)
  expect([before, corners.bytes]).toEqual([(4 + 4) + 4 + 4, 30 * 20 * 16]) // half of a picture of 60 by 40
})
