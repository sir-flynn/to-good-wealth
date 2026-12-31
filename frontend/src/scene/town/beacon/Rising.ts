import { BufferGeometry, DataTexture, Float32BufferAttribute, Group, Mesh, type MeshStandardMaterial } from 'three'
import type { Preset } from '../../../settings/quality'
import { townMaterial, type TownLight } from '../draw/material'
import { patched } from '../draw/patched'
import type { Detail } from '../draw/town'
import type { Welded } from '../draw/weld'
import { PARTS, type Part } from '../kit/bag'
import type { Rise } from './rise'

/** Metres above its walls from which the roof comes down. */
const DROP = 3.5
/** The ground of a block lies this far above the height it is given, and is there before anything stands on it. */
const GROUND = 0.4
/** Below everything, for what is not to be seen at all. */
const NOWHERE = -999

export interface RisingLook {
  /** The town's two pictures from above, its light and its steps of shade, so that nothing changes when the building is handed back. */
  map: DataTexture
  paint: DataTexture
  steps: number
  light: TownLight
  arrival: Preset['arrival']
}

interface Own { uTop: { value: number }; uLift: { value: number }; uTall: { value: number }; uFoot: { value: number }; uEdge: { value: number }; uWarm: { value: number }; uLit: { value: number } }

function risingMaterial({ map, paint, steps, light, arrival }: RisingLook, foot: number) {
  const { material, light: town } = townMaterial({ map, paint, steps })
  const own: Own = { uTop: { value: NOWHERE }, uLift: { value: 0 }, uTall: { value: 1 }, uFoot: { value: foot }, uEdge: { value: 0 }, uWarm: { value: 0 }, uLit: { value: 0 } }
  const { uSunk: _, ...shared } = light // the town's own copy of the block is kept down, and this one is not
  Object.assign(town, shared)
  const draw = material.onBeforeCompile
  material.defines!.COURSES = arrival === 'courses' ? 1 : 0
  material.onBeforeCompile = (shader, gl) => {
    draw.call(material, shader, gl)
    Object.assign(shader.uniforms, own)
    shader.vertexShader = patched(shader.vertexShader, [
      ['attribute vec4 info;', 'uniform float uLift,uTall,uFoot;attribute vec4 info;'],
      ['transformed=vL*256.;', 'transformed=vL*256.;transformed.y=(max(vL.y-uFoot,0.)*uTall+min(vL.y,uFoot)+uLift)*256.;'],
    ])
    shader.fragmentShader = patched(shader.fragmentShader, [
      ['uniform sampler2D uMap,', 'uniform float uTop,uEdge,uWarm,uLit;uniform sampler2D uMap,'],
      // laid in courses, and never everywhere at once
      ['diffuseColor.rgb=col;', `float under=uTop-vL.y;
#if COURSES
if(uEdge>0.)under=floor((uTop+.9*(h2(floor(vL.xz/1.3))-.5))/.45)*.45-vL.y;
#endif
if(under<0.)discard;
tGlow=tGlow*uLit+vec3(1.,.4,.1)*1.5*uEdge*smoothstep(.9,0.,under)+col*vec3(1.,.56,.26)*uWarm;
diffuseColor.rgb=col;`],
    ])
  }
  material.customProgramCacheKey = () => `town rising ${arrival}`
  return { material, own }
}

/** One block of a town while it goes up or comes down, drawn from the town's own shapes. */
export class Rising {
  readonly group = new Group()
  private readonly parts: Record<Part, { mesh: Mesh<BufferGeometry, MeshStandardMaterial>; own: Own }>

  /** `ranges` are where its bags are in the town's index; `foot` and `top` are the heights of its ground and its highest thing, in metres. */
  constructor(town: BufferGeometry, ranges: Welded['ranges'], private readonly foot: number, private readonly top: number, private readonly look: RisingLook) {
    this.parts = Object.fromEntries(PARTS.map((part) => {
      const geometry = new BufferGeometry() // the numbers themselves stay the town's: only which of them are drawn is its own
      for (const name of Object.keys(town.attributes)) geometry.setAttribute(name, town.getAttribute(name))
      geometry.setIndex(town.index)
      geometry.boundingSphere = town.boundingSphere
      const { material, own } = risingMaterial(look, foot)
      for (const range of ranges) if (range[part][1]) geometry.addGroup(...range[part], 0)
      const mesh = new Mesh(geometry, [material]) as unknown as Mesh<BufferGeometry, MeshStandardMaterial>
      mesh.frustumCulled = false
      mesh.raycast = () => {} // its corners are on the graphics card alone
      this.group.add(mesh)
      return [part, { mesh, own }]
    })) as typeof this.parts
  }

  /** `warm` is the light of the beacon on it, 0 to 1. */
  show({ walls, roof, fittings, things, lights, tall: stretched, edge }: Rise, warm = 0) {
    const { foot, top, parts, look: { arrival } } = this
    const tall = top - foot
    const whole = arrival === 'whole'
    /** In one piece it comes up out of the ground, which hides what is still to come. */
    const sunk = (walls - 1) * tall
    const set = (part: Part, share: number, lift: number, upTo: number) => {
      const { mesh, own } = parts[part]
      mesh.visible = share > 0
      own.uTop.value = whole || share >= 1 ? 9999 : foot + GROUND + upTo * tall
      own.uLift.value = whole && part !== 'things' ? sunk : lift
      own.uEdge.value = whole || part === 'things' ? 0 : edge
      own.uWarm.value = warm * 0.4
      own.uLit.value = lights
      own.uTall.value = part === 'things' ? 1 : stretched
    }
    set('walls', walls, 0, walls)
    set('roof', whole ? walls : roof, sunk + (1 - roof) * DROP, 1.5)
    set('fittings', whole ? walls : fittings, 0, Math.min(walls, fittings))
    set('things', 1, 0, things)
    // its ground is there from the first, and everything else upon it comes last
    if (things < 1) parts.things.own.uTop.value = foot + GROUND + things * tall
  }

  dispose() {
    for (const { mesh } of Object.values(this.parts)) {
      for (const each of [mesh.material].flat()) each.dispose()
      // three.js lets go of the numbers with the shape, and these are the town's
      mesh.geometry.setIndex(null)
      for (const name of Object.keys(mesh.geometry.attributes)) mesh.geometry.deleteAttribute(name)
      mesh.geometry.dispose()
    }
  }
}

/** Something that is never seen, for the graphics card to have the shaders of a block ready before the first goes up, and to keep them after it. */
export function spareRising(arrival: Preset['arrival'], details: readonly Pick<Detail, 'heights' | 'steps'>[]) {
  const group = new Group()
  const spares = details.map(({ heights, steps }) => {
    const map = new DataTexture(null, heights, heights)
    const { light, material: plain } = townMaterial({ map, paint: map, steps })
    plain.dispose()
    // without normals three.js makes other shaders, for flat shading, which these are not written for
    const shape = new BufferGeometry().setAttribute('normal', new Float32BufferAttribute([], 3))
    return new Mesh(shape, risingMaterial({ map, paint: map, steps, light, arrival }, 0).material)
  })
  group.add(...spares)
  return { group, dispose() { for (const { material } of spares) material.dispose() } }
}

/** Where to draw a town without these bags: the stretches of its index in between, for the groups of its geometry. */
export function without({ ranges, index }: Pick<Welded, 'ranges' | 'index'>, bags: readonly number[]): [start: number, count: number][] {
  const gaps = bags.map((bag) => {
    const [first] = ranges[bag][PARTS[0]]
    return [first, first + PARTS.reduce((sum, part) => sum + ranges[bag][part][1], 0)] as const
  }).sort((a, b) => a[0] - b[0])
  let at = 0
  const kept: [number, number][] = []
  for (const [from, to] of [...gaps, [index.length, index.length] as const]) {
    if (from > at) kept.push([at, from - at])
    at = to
  }
  return kept
}
