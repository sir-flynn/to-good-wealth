import { type BufferGeometry, Light, type Line, type Material, type Mesh, type Object3D, type Points, Scene, type Sprite, Texture, type WebGLRenderer } from 'three'
import { borrowWaterGrade } from '../../environment/rainwater/waterGrade'
import type { Preset } from '../../settings/presets'
import { Holds } from './holds'

/** Whatever three draws by itself. */
export type Drawn = Mesh | Points | Line | Sprite
export const isDrawn = (thing: Object3D): thing is Drawn => 'isMesh' in thing || 'isPoints' in thing || 'isLine' in thing || 'isSprite' in thing

/**
 * The same thing in another scene: it lies wherever the first one lies, and is whatever the first one is, but for what is given here. Never add
 * it with `add`, which would take the first one from its own place.
 */
export const standFor = <T extends Object3D>(thing: T, scene: Scene, own: Partial<T> = {}): T =>
  Object.assign(Object.create(thing) as T, { children: [], ...own }, { parent: scene })

/** Every picture that a material shows, whether it is one of three's own or has a shader of ours. */
export function picturesOf(material: Material): Texture[] {
  const uniforms = 'uniforms' in material ? Object.values(material.uniforms as Record<string, { value: unknown }>).map(({ value }) => value) : []
  return [...Object.values(material), ...uniforms].flat().filter((value) => value instanceof Texture)
}

export const materialsOf = ({ material }: Drawn): Material[] => [material].flat()

/** Whether it is to be seen, going by everything it is in, and null if it is no longer in the scene. */
function seenIn(scene: Scene, thing: Object3D): boolean | null {
  let seen = true
  for (let at: Object3D | null = thing; at; at = at.parent) {
    seen &&= at.visible
    if (at === scene) return seen
  }
  return null
}

interface Part { from: Drawn; copy: Drawn; geometry: BufferGeometry; after: BufferGeometry | null; seen: boolean }
interface Lamp { from: Light; copy: Light }

/**
 * Plays the board as it was, at the level that is still on the canvas, while the real one is fitted out for another and its shaders are made.
 * The pieces, the camera, the water and the sky go on, since each part is the real one in all but its shape and its material. Nothing that it
 * needs leaves the graphics card before it has ended.
 */
export class Understudy {
  readonly scene = new Scene()
  private readonly parts: Part[] = []
  private readonly lamps: Lamp[] = []
  private readonly holds = new Holds()
  private readonly exposure: number
  private readonly after: (() => void)[] = []

  constructor(private readonly gl: WebGLRenderer, private readonly live: Scene, private readonly look: Preset) {
    const { scene, holds } = this
    this.exposure = gl.toneMappingExposure
    scene.matrixWorldAutoUpdate = false
    Object.assign(scene, { fog: live.fog, environment: live.environment, environmentIntensity: live.environmentIntensity })
    live.traverse((from) => {
      if (from instanceof Light) {
        const copy = standFor(from, scene, { visible: Boolean(seenIn(live, from)), color: from.color.clone(), intensity: from.intensity })
        scene.children.push(copy)
        this.lamps.push({ from, copy })
        holds.keep(from)
      } else if (isDrawn(from)) {
        const { geometry, material } = from
        const copy = standFor<Drawn>(from, scene, { geometry, material, visible: true })
        // a mirror leaves the real one out of its own picture, and has to leave this one out as well
        const before = from.onBeforeRender
        copy.onBeforeRender = (...told) => {
          copy.visible = false
          before.apply(from, told)
          copy.visible = true
        }
        scene.children.push(copy)
        this.parts.push({ from, copy, geometry, after: null, seen: Boolean(seenIn(live, from)) })
        holds.keep(geometry)
        for (const each of materialsOf(from)) [each, ...picturesOf(each)].forEach((thing) => holds.keep(thing))
        if ('dispose' in from) holds.keep(from as unknown as { dispose(): void })
      }
    })
  }

  /** Something else to do once it has ended, such as letting go of what it still shows. */
  then(work: () => void) { this.after.push(work) }

  /** Everything is as it will be at the next level, so whatever shape changes from now on has changed in the game. */
  settle() { for (const part of this.parts) part.after = part.from.geometry }

  /** Draws it. `draw` is given the scene to draw, and must do so at once. */
  paint(draw: (scene: Scene) => void) {
    const { gl, live, scene, look } = this
    live.updateMatrixWorld()
    for (const part of this.parts) {
      const seen = seenIn(live, part.from)
      part.copy.visible = part.seen = seen ?? part.seen
      if (seen === null) part.from.userData.refresh?.() // nobody else asks the last level's mirror for a new picture
      // whatever has left the scene may have lost its shape on the way out
      if (seen !== null && part.after && part.from.geometry !== part.after) part.copy.geometry = part.from.geometry
    }
    this.followLamps()
    const { toneMappingExposure } = gl
    const giveBack = borrowWaterGrade(look.surface)
    gl.toneMappingExposure = this.exposure
    try {
      draw(scene)
    } finally {
      gl.toneMappingExposure = toneMappingExposure
      giveBack()
    }
  }

  /** The sun goes on, as long as the next level has the same lamps in the same strength. */
  private followLamps() {
    const now = new Map<string, Light>()
    this.live.traverse((thing) => { if (thing instanceof Light && thing.name) now.set(thing.name, thing) })
    for (const { from, copy } of this.lamps) {
      const next = now.get(from.name)
      if (!next) continue
      copy.color.copy(next.color)
      copy.intensity = next.intensity
      copy.matrixWorld = next.matrixWorld
      if ('target' in copy && 'target' in next) copy.target = next.target
    }
    if (this.lamps.some(({ from }) => now.has(from.name))) this.scene.environmentIntensity = this.live.environmentIntensity
  }

  end() {
    const used = new Set<object>()
    this.live.traverse((thing) => {
      used.add(thing)
      if (!isDrawn(thing)) return
      used.add(thing.geometry)
      for (const each of materialsOf(thing)) [each, ...picturesOf(each)].forEach((one) => used.add(one))
    })
    this.holds.end((thing) => used.has(thing))
    for (const work of this.after.splice(0)) work()
  }
}

/** The one that is playing, if any. */
export const understudy: { now: Understudy | null } = { now: null }

/** For what a level leaves behind and only the understudy may still show: goes at once, or once it has ended. */
export const whenUnseen = (work: () => void) => (understudy.now ? understudy.now.then(work) : work())
