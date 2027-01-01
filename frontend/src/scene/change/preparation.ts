import {
  type BufferGeometry, type Camera, HalfFloatType, type Light, type Material, type Mesh, MeshDepthMaterial, type Scene, Scene as Stage, type Side, type Texture, type WebGLRenderer, WebGLRenderTarget,
} from 'three'
import type { Preset } from '../../settings/presets'
import { cardDone } from '../cardDone'
import { askFor, elsewhere, nextTask } from '../compile'
import { finishes } from '../effects/finishing'
import { PATIENCE_MS, patience } from '../patience'
import { LikeScreen } from '../stage/likeScreen'
import { castingSide } from './castingSide'
import { inLook } from './look'
import { type Drawn, materialsOf, picturesOf, standFor } from './understudy'

/** For how long the page may be kept busy before it gets a turn: a share of the time that it took for its last one, within these. */
const SLICE_MS = [4, 24] as const
const SHARE = 0.25
/** How many things the graphics card is handed before it is waited for. Each wait may take as long as the picture that is being drawn. */
const HANDFUL = 3
/** Before the first picture nobody sees the board stand still, and everybody waits for it. The page still has its turns. */
export const IN_A_HURRY = { atOnce: Infinity, handful: 12, large: 12 }
/** Shaders the graphics card works on at a time. With more, the processor has nothing left for the picture that is still drawn. */
const AT_ONCE = 3
const LOOK_AGAIN_MS = 8

interface Program { program?: unknown; isReady(): boolean; getUniforms(): unknown }

/** Every shader that a material has been drawn with or may be, as one that is seen through from both sides has two. */
const programsOf = (gl: WebGLRenderer, material: Material) => [...(gl.properties.get(material) as { programs?: Map<string, Program> }).programs?.values() ?? []]

/**
 * Does something that gives materials the shaders of another level, and gives them back those they had. Three would go on with the new one,
 * ready or not, wherever neither the lights nor the target tell it that the picture is still the old one.
 */
function keepingShaders<T>(gl: WebGLRenderer, materials: readonly Material[], work: () => T): T {
  const had = materials.map((material) => {
    const of = gl.properties.get(material) as { currentProgram?: Program; uniformsList?: unknown }
    return { of, program: of.currentProgram }
  })
  const done = work()
  for (const { of, program } of had) if (program?.program) Object.assign(of, { currentProgram: program, uniformsList: null })
  return done
}

/** What three makes another shader for, apart from the material. */
function kindOf(thing: Drawn) {
  const { attributes, morphAttributes } = thing.geometry as BufferGeometry
  const { instanceColor } = thing as { instanceColor?: unknown }
  return [thing.type, 'isInstancedMesh' in thing, Boolean(instanceColor), attributes.color?.itemSize, Boolean(attributes.normal), Boolean(attributes.tangent), Object.keys(morphAttributes).length, thing.castShadow].join()
}

/** The materials three draws shadows with are its own, so these stand in for them, and are kept since their shaders would go with them. */
const casters = new Map<string, MeshDepthMaterial>()
function caster(side: Side, map: Texture | null): MeshDepthMaterial {
  const kind = `${side} ${map?.channel}`
  const material = casters.get(kind) ?? new MeshDepthMaterial({ side, map })
  casters.set(kind, material)
  return material
}

/** Shapes above this many bytes go to the graphics card one at a time. */
const LARGE = 200_000
const weightOf = ({ attributes, index }: BufferGeometry) => [...Object.values(attributes), index].reduce((sum, each) => sum + (each && 'array' in each ? each.array.byteLength : 0), 0)

/** Shaders that three knows all about, so that nobody has to ask the card about them again, and those that something has been drawn with. */
const [familiar, used] = [new WeakSet<Program>(), new WeakSet<Program>()]

/** What the graphics card holds of ours, until somebody lets go of it. Most of a scene stays from one level to the next. */
class OnCard<T extends BufferGeometry | Texture> {
  private there = new WeakSet<T>()
  private readonly forget = ({ target }: { target: unknown }) => { this.there.delete(target as T) }
  has(thing: T) { return this.there.has(thing) }
  add(thing: T) {
    this.there.add(thing)
    thing.addEventListener('dispose', this.forget as never)
  }
  clear() { this.there = new WeakSet() }
}
const [shapes, pictures] = [new OnCard<BufferGeometry>(), new OnCard<Texture>()]

/** A card that has given up comes back with nothing on it. */
export function forgetCard() {
  shapes.clear()
  pictures.clear()
}

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Has the graphics card make ready whatever a scene is drawn with at one level, a little at a time and without drawing it: the shaders, the
 * pictures and the shapes. Drawn any sooner, the whole page would stand still until the card had them.
 */
export class Preparation {
  private readonly offScreen: boolean
  private readonly known = new WeakMap<Material, Set<string>>()
  private readonly trial: { target: WebGLRenderTarget; dispose(): void }
  /** Shaders that the card never said were ready. Whatever is drawn with them comes as it is, and everything else need not wait for them. */
  readonly hopeless = new Set<unknown>()
  private turnEnds = 0
  private handed = 0

  constructor(private readonly gl: WebGLRenderer, private readonly scene: Scene, private readonly quality: Preset, private readonly pace = { atOnce: AT_ONCE, handful: HANDFUL, large: 1 }) {
    this.offScreen = finishes(quality)
    // a few dots of the same kind as the picture itself, as some cards make each shader ready for one kind alone
    if (this.offScreen) {
      const target = new WebGLRenderTarget(4, 4, { type: HalfFloatType, samples: 4 })
      this.trial = { target, dispose: () => target.dispose() }
    } else this.trial = new LikeScreen(4, 4, gl.getContextAttributes()?.antialias ? undefined : 0)
  }

  isKnown(thing: Drawn) {
    const kind = kindOf(thing)
    return shapes.has(thing.geometry) && materialsOf(thing).every((material) => this.known.get(material)?.has(kind))
  }

  /** Asks for every shader that something needs, without waiting. */
  ask(thing: Drawn, camera: Camera): Program[] {
    const { gl, scene, quality, offScreen } = this
    const alone = standFor(thing, scene)
    const shadow = thing.castShadow && quality.shadows && 'isMesh' in thing
    return inLook(gl, quality, () => {
      keepingShaders(gl, materialsOf(thing), () => askFor(offScreen ? elsewhere : null, gl, alone, camera, scene))
      const asked = materialsOf(thing).flatMap((material) => programsOf(gl, material))
      if (shadow) {
        const { fog } = scene
        scene.fog = null // as three draws them
        for (const each of materialsOf(thing)) {
          const material = caster(castingSide(each), 'map' in each ? each.map as Texture | null : null)
          askFor(elsewhere, gl, standFor(thing as Mesh, scene, { material }), camera, scene)
          asked.push(...programsOf(gl, material))
        }
        scene.fog = fog
      }
      return asked
    })
  }

  /** Whether the graphics card has every shader for it already, as for a second piece. If not, they have been asked for. */
  isAtHand(thing: Drawn, camera: Camera): boolean {
    const before = new Set<unknown>(this.gl.info.programs)
    return this.ask(thing, camera).every((program) => before.has(program) && program.isReady())
  }

  /** Makes all of this ready. Settles early once nobody waits for it any more, or if the graphics card has given up. */
  async make(things: readonly Drawn[], camera: Camera, wanted: () => boolean): Promise<void> {
    const { gl } = this
    const goesOn = () => wanted() && !gl.getContext().isContextLost()
    const fresh = things.filter((thing) => !this.isKnown(thing))
    const met = new Set<Program>()
    let waiting: Program[] = []
    const settle = async (most: number) => {
      const hopes = patience(gl, PATIENCE_MS, goesOn)
      while (hopes()) {
        const ready = waiting.filter((program) => program.program && program.isReady())
        waiting = waiting.filter((program) => program.program && !ready.includes(program))
        if (ready.length) await this.card(true) // or the answers would have to wait for the picture
        for (const program of ready) {
          await this.turn()
          // three may have thrown it away meanwhile, and asking after one that has gone is an error
          if (program.program) program.getUniforms()
          familiar.add(program)
        }
        if (waiting.length <= most) return
        await wait(LOOK_AGAIN_MS)
      }
      for (const program of waiting) this.hopeless.add(program)
      waiting = []
    }
    const asked = new Set<string>()
    for (const thing of fresh) {
      if (!goesOn()) return
      const name = `${materialsOf(thing).map(({ uuid }) => uuid).join()} ${kindOf(thing)}`
      if (asked.has(name)) continue
      asked.add(name)
      for (const program of this.ask(thing, camera)) {
        if (met.has(program) || familiar.has(program) || this.hopeless.has(program)) continue
        met.add(program)
        waiting.push(program)
      }
      await settle(this.pace.atOnce - 1)
      await this.turn()
    }
    await settle(0)
    await this.pictures(fresh, goesOn)
    for (const thing of fresh) {
      if (!goesOn()) return
      // somebody may have let go of it meanwhile, and its shaders with it
      const programs = materialsOf(thing).map((material) => programsOf(gl, material))
      if (programs.some((own) => !own.length || own.some((program) => this.hopeless.has(program)))) continue
      if (shapes.has(thing.geometry) && programs.flat().every((program) => used.has(program))) {
        this.note(thing)
        continue
      }
      const large = !shapes.has(thing.geometry) && weightOf(thing.geometry) > LARGE
      const fresh = this.draw(thing, camera)
      // a card finishes a shader only as it first draws with it, which took one 120 ms, so no two of those go together
      await (fresh || large ? this.card(true) : this.turn())
    }
  }

  private note(thing: Drawn) {
    const kind = kindOf(thing)
    for (const material of materialsOf(thing)) this.known.set(material, (this.known.get(material) ?? new Set()).add(kind))
  }

  dispose() { this.trial.dispose() }

  /** Lets the page have a turn, if it has waited long enough. */
  private async turn() {
    const now = performance.now()
    if (now < this.turnEnds) return
    await nextTask()
    const took = performance.now() - now
    this.turnEnds = performance.now() + Math.min(SLICE_MS[1], Math.max(SLICE_MS[0], took * SHARE))
  }

  /** Waits until the graphics card has done all it was given. It is handed things faster than it can take them, and the picture would have to wait for the lot. */
  private async card(large = false) {
    if (++this.handed < (large ? this.pace.large : this.pace.handful)) return this.turn()
    this.handed = 0
    await cardDone(this.gl)
  }

  private async pictures(things: readonly Drawn[], goesOn: () => boolean) {
    for (const picture of new Set(things.flatMap(materialsOf).flatMap(picturesOf))) {
      if (pictures.has(picture) || !picture.image || picture.isRenderTargetTexture) continue
      if (!goesOn()) return
      this.gl.initTexture(picture)
      pictures.add(picture)
      await this.card()
    }
  }

  /** Draws something where nobody sees it, which hands its shape over. Says whether a shader has been used for the first time. */
  private draw(thing: Drawn, camera: Camera): boolean {
    const { gl, scene, trial, quality } = this
    const stage = new Stage()
    Object.assign(stage, { matrixWorldAutoUpdate: false, fog: scene.fog, environment: scene.environment })
    // its shaders are those for just as many lamps and shadows
    scene.traverseVisible((lamp) => { if ('isLight' in lamp) stage.children.push(standFor(lamp as Light, stage)) })
    stage.children.push(standFor<Drawn>(thing, stage, { visible: true, frustumCulled: false, onBeforeRender: () => {} }))
    const before = gl.getRenderTarget()
    inLook(gl, quality, () => {
      const { autoUpdate, needsUpdate } = gl.shadowMap
      Object.assign(gl.shadowMap, { autoUpdate: false, needsUpdate: false })
      try {
        gl.setRenderTarget(trial.target)
        keepingShaders(gl, materialsOf(thing), () => gl.render(stage, camera))
      } finally {
        gl.setRenderTarget(before)
        Object.assign(gl.shadowMap, { autoUpdate, needsUpdate })
      }
    })
    shapes.add(thing.geometry)
    this.note(thing)
    const fresh = materialsOf(thing).flatMap((material) => programsOf(gl, material)).filter((program) => !used.has(program))
    for (const program of fresh) used.add(program)
    return fresh.length > 0
  }
}
