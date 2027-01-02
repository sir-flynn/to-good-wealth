import { Group, InstancedBufferAttribute, InstancedMesh, Matrix4, Mesh, PlaneGeometry, SphereGeometry, Vector4 } from 'three'
import { seeded } from '../../../models/sculpt/random'
import { STREETS } from '../light/air.glsl'
import type { DinnerLevel } from '../levels'
import { type Clock, houseMaterial, landMaterial, skyMaterial, treeMaterial } from './materials'
import { type House, houses, type Kind, KINDS, SPIRE, trees, WEDGE } from './plan'
import { mould, spire, wedge } from './shapes'

const FURTHEST = 40_000
/** Each kind is drawn by itself, and nearer houses first. */
const isGlass = ({ kind, tall, seed }: House) => Number(kind === 'glass' || (kind === 'far' && tall > 90 && seed > 0.45))

function row(kind: Kind, all: House[]): InstancedMesh {
  const shape = mould(kind)
  const mesh = new InstancedMesh(shape, undefined, all.length)
  const about = new Float32Array(all.length * 4)
  const at = new Matrix4()
  all.forEach((house, i) => {
    mesh.setMatrixAt(i, at.makeScale(house.wide, house.tall, house.deep).setPosition(house.x, 0, house.z))
    about.set([house.lit, house.seed, house.stone, isGlass(house)], i * 4)
  })
  shape.setAttribute('about', new InstancedBufferAttribute(about, 4))
  return mesh
}

/** The city below, in steps that each take the page a few milliseconds. */
export function* buildCity({ roofs, detailed, trees: most }: DinnerLevel, uTime: Clock): Generator<void, Group> {
  const city = new Group()
  city.position.y = STREETS
  const all = yield* houses(roofs, detailed)
  yield
  const stone = houseMaterial()
  for (const kind of KINDS) {
    const some = all.filter(house => house.kind === kind)
    if (!some.length) continue
    const mesh = row(kind, some)
    mesh.material = stone
    mesh.frustumCulled = false
    city.add(mesh)
    yield
  }
  for (const [shape, [x, z], about] of [[wedge(WEDGE.length), WEDGE.nose, [26, 0.31, 0.5, 0]], [spire(), [SPIRE.x, SPIRE.z], [0, 0.72, 0.55, 0]]] as const) {
    const material = houseMaterial(true)
    material.uniforms.about.value = new Vector4(...about)
    const mesh = new Mesh(shape, material)
    mesh.position.set(x, 0, z)
    city.add(mesh)
  }
  yield

  const wood = trees(most)
  const crowns = new InstancedMesh(new SphereGeometry(1, 6, 4), treeMaterial(), wood.length)
  const [at, random] = [new Matrix4(), seeded(5)]
  wood.forEach(({ x, z, size }, i) => crowns.setMatrixAt(i, at.makeRotationY(random() * 6).scale({ x: size, y: size * 0.85, z: size } as never).setPosition(x, size * 0.8 + 1.5, z)))
  crowns.frustumCulled = false
  city.add(crowns)

  const land = new Mesh(new PlaneGeometry(FURTHEST * 2, FURTHEST * 1.1).rotateX(-Math.PI / 2).translate(0, 0, -FURTHEST * 0.5), landMaterial(uTime))
  land.renderOrder = 1 // after the houses, which hide most of it
  const sky = new Mesh(new SphereGeometry(1, 24, 12).scale(-1, 1, 1), skyMaterial())
  sky.renderOrder = 2
  land.frustumCulled = sky.frustumCulled = false
  city.add(land, sky)
  return city
}
