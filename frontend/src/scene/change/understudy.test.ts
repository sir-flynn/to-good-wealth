import { BoxGeometry, BufferGeometry, DirectionalLight, Group, Mesh, MeshStandardMaterial, Scene, Texture, type WebGLRenderer } from 'three'
import { expect, it, vi } from 'vitest'
import { setWaterGrade, waterGrade } from '../../environment/rainwater/waterGrade'
import { PRESETS } from '../../settings/presets'
import { Understudy, understudy, whenUnseen } from './understudy'

function board() {
  const gl = { toneMappingExposure: 1.8 } as WebGLRenderer
  const live = new Scene()
  const group = new Group()
  const [stone, piece] = [new Mesh(new BoxGeometry(), new MeshStandardMaterial({ map: new Texture() })), new Mesh(new BoxGeometry(), new MeshStandardMaterial())]
  const sun = Object.assign(new DirectionalLight('#ff8800', 2), { name: 'sun' })
  live.add(group.add(stone, piece), sun)
  live.updateMatrixWorld()
  return { gl, live, group, stone, piece, sun, double: new Understudy(gl, live, PRESETS.medium) }
}
type Board = ReturnType<typeof board>
const seen = ({ double }: Board) => {
  let found: Mesh[] = []
  double.paint((scene) => { found = (scene.children as Mesh[]).filter((each) => each.isMesh && each.visible) })
  return found
}

it('goes on with the old shape and material, where the real one is now', () => {
  const at = board()
  const { stone, piece, double } = at
  const [shape, material] = [stone.geometry, stone.material]
  stone.geometry = new BoxGeometry(2)
  stone.material = new MeshStandardMaterial()
  double.settle()
  piece.position.x = 3
  const [oldStone, oldPiece] = seen(at)
  expect([oldStone.geometry, oldStone.material]).toEqual([shape, material])
  expect(oldPiece.matrixWorld.elements[12]).toBe(3)
  expect(stone.parent).toBe(piece.parent) // the real ones are where they were
})

it('still shows what has left the scene, and hides what the game has hidden', () => {
  const at = board()
  at.group.remove(at.stone)
  expect(seen(at)).toHaveLength(2)
  at.group.visible = false
  expect(seen(at)).toHaveLength(1)
  at.group.visible = true
  at.piece.visible = false
  expect(seen(at)).toHaveLength(1)
})

it('takes a shape that changes in the game, such as another dream, once the next level has its own', () => {
  const at = board()
  at.double.settle()
  const dream = (at.stone.geometry = new BoxGeometry(5))
  expect(seen(at)[0].geometry).toBe(dream)
})

it('keeps the shape of what has left the scene, even if that is taken from it', () => {
  const at = board()
  const shape = at.stone.geometry
  at.double.settle()
  at.group.remove(at.stone)
  at.stone.geometry = new BufferGeometry() as BoxGeometry
  expect(seen(at)[0].geometry).toBe(shape)
})

it('keeps all that it shows on the graphics card until it has ended', () => {
  const { stone, double, group } = board()
  const gone = vi.fn()
  const { geometry, material } = stone
  for (const each of [geometry, material, material.map!]) each.addEventListener('dispose', gone)
  group.remove(stone)
  for (const each of [geometry, material, material.map!]) each.dispose()
  expect(gone).not.toHaveBeenCalled()
  double.end()
  expect(gone).toHaveBeenCalledTimes(3)
})

it('keeps what the scene uses again when somebody changes their mind', () => {
  const { stone, double } = board()
  const gone = vi.fn()
  stone.geometry.addEventListener('dispose', gone)
  stone.geometry.dispose()
  double.end()
  expect(gone).not.toHaveBeenCalled()
})

it('follows the sun of the next level, and leaves its light and its water to the old one', () => {
  const { gl, live, sun, double } = board()
  const next = Object.assign(new DirectionalLight('#0000ff', 0.5), { name: 'sun' })
  live.remove(sun)
  live.add(next)
  gl.toneMappingExposure = 1
  setWaterGrade('plain')
  double.paint((scene) => {
    const [lamp] = scene.children.filter((each) => each instanceof DirectionalLight)
    expect([lamp.intensity, lamp.color.getHexString()]).toEqual([0.5, '0000ff'])
    expect([gl.toneMappingExposure, waterGrade()]).toEqual([1.8, 1])
  })
  expect([gl.toneMappingExposure, waterGrade()]).toEqual([1, 0])
  expect(sun.intensity).toBe(2)
})

it('leaves a mirror out of its own picture, both the real one and its own', () => {
  const at = board()
  const during: boolean[] = []
  const mirror = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
  at.live.add(mirror)
  const double = new Understudy(at.gl, at.live, PRESETS.high)
  const copy = double.scene.children.at(-1)!
  mirror.onBeforeRender = () => {}
  expect(copy).not.toBe(mirror)
  const reflecting = new Mesh(new BoxGeometry(), new MeshStandardMaterial())
  reflecting.onBeforeRender = () => { during.push(own.visible) }
  at.live.add(reflecting)
  const own = new Understudy(at.gl, at.live, PRESETS.high).scene.children.at(-1)!
  ;(own as Mesh).onBeforeRender(at.gl, at.live, null!, null!, null!, null!)
  expect([...during, own.visible]).toEqual([false, true])
})

it('has what a level leaves behind go at once, or once nobody sees it any more', () => {
  const work = vi.fn()
  whenUnseen(work)
  expect(work).toHaveBeenCalledOnce()
  const { double } = board()
  understudy.now = double
  whenUnseen(work)
  expect(work).toHaveBeenCalledOnce()
  understudy.now = null
  double.end()
  expect(work).toHaveBeenCalledTimes(2)
})
