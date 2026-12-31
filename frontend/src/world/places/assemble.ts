import { BufferAttribute, BufferGeometry, Group, InstancedBufferAttribute, InstancedMesh, Mesh, Sphere, Vector3 } from 'three'
import type { PlaceDetail } from './detail'
import type { Finishes } from './kit/finishes'
import { type Model, trianglesOf } from './kit/parts'
import type { Ball, Shape } from './kit/shape'
import { thinned } from './thin'

const round = ([x, y, z, radius]: Ball) => new Sphere(new Vector3(x, y, z), radius)

function geometryOf({ attributes, index, ball }: Shape): BufferGeometry {
  const geometry = new BufferGeometry()
  for (const [name, { array, size }] of Object.entries(attributes)) geometry.setAttribute(name, new BufferAttribute(array, size))
  if (index) geometry.setIndex(new BufferAttribute(index, 1))
  geometry.boundingSphere = round(ball)
  return geometry
}

const bytesIn = ({ shapes, parts }: Model) => Object.values(shapes).reduce((sum, { attributes, index }) => sum + Object.values(attributes).reduce((all, { array }) => all + array.byteLength, index?.byteLength ?? 0), 0)
  + parts.reduce((sum, { crowd }) => sum + (crowd?.matrices.byteLength ?? 0) + (crowd?.colours?.byteLength ?? 0), 0)

/** Turns a model into things three.js can draw. `turn` is how the building stands against the map. */
export function assemble(model: Model, finishes: Finishes, turn: number) {
  const shapes = new Map(Object.entries(model.shapes).map(([key, shape]) => [key, geometryOf(shape)]))
  const [map, building] = [new Group(), new Group()]
  building.rotation.y = turn
  map.add(building)
  const things = model.parts.map((part) => {
    const { name, frame, finish, shape, crowd, ball, casts = false, receives = false } = part
    const [geometry, material] = [shapes.get(shape)!, finishes.of(finish)]
    let mesh: Mesh
    if (crowd) {
      const many = new InstancedMesh(geometry, material, 0)
      many.instanceMatrix = new InstancedBufferAttribute(crowd.matrices, 16)
      if (crowd.colours) many.instanceColor = new InstancedBufferAttribute(crowd.colours, 3)
      many.count = crowd.count
      many.boundingSphere = round(ball)
      mesh = many
    } else mesh = new Mesh(geometry, material)
    mesh.name = name
    mesh.userData.finish = finish
    mesh.castShadow = casts
    mesh.receiveShadow = receives
    ;(frame === 'map' ? map : building).add(mesh)
    return { part, mesh, whole: geometry, plain: part.afar && shapes.get(part.afar.shape) }
  })
  return {
    group: map,
    meshes: things.map(({ mesh }) => mesh),
    bytes: bytesIn(model),
    /** Triangles, if all of it were in the picture. */
    triangles: { whole: trianglesOf(model), afar: trianglesOf(model, undefined, true) },
    /** Leaves out what cannot be missed from so many metres away. */
    thin(metres: number, calm: number, detail: PlaceDetail) {
      for (const { part, mesh, whole, plain } of things) {
        const drawn = thinned(part, metres, calm, detail)
        mesh.geometry = drawn.plain && plain ? plain : whole
        mesh.visible = drawn.share > 0
        if (part.crowd) (mesh as InstancedMesh).count = Math.ceil(part.crowd.count * drawn.share)
      }
    },
    dispose() {
      for (const { mesh } of things) if (mesh instanceof InstancedMesh) mesh.dispose()
      for (const geometry of shapes.values()) geometry.dispose()
    },
  }
}
export type Assembled = ReturnType<typeof assemble>
