import { Group, MathUtils, Mesh } from 'three'
import { createSolidMaterial, type Detail } from '../../../models/materials/solid'
import { modelGeometry } from '../../../models/sculpt/model'
import { buildRostrum } from '../../../models/speech/rostrum'
import type { Preset } from '../../../settings/quality'
import type { Ground } from '../shows/ground'

const GRAIN = 5
/** Deep enough that it starts out of sight. */
const DEPTH = 1
const RISES = 0.6
/** From the edge of the space to the middle of the stage, which stands outside the ring, where no piece goes. A low one fits under a panel. */
const USUAL = { beside: 0.4, size: 1.2 }
const LOW = { beside: 0.27, size: 0.82 }
/** How high the microphone is on a stage of size 1. */
const MOUTH = 0.84
/** How brightly it is lit between phrases, as a share of how it is during one. */
const LISTENING = 0.6

/** One time on it, from when it comes up to when it has gone down again. */
interface Turn { from: number; ends: number; still: boolean; voice: { from: number; ends: number } }

/** The small stage with a microphone that comes up out of the water beside a space. There is one, so a new speech takes it from the last. */
export class Rostrum {
  readonly group = new Group()
  private readonly solid: ReturnType<typeof createSolidMaterial>
  private turn: Turn | null = null

  constructor(detail: Detail, surface: Preset['surface']) {
    this.solid = createSolidMaterial(detail, surface, GRAIN)
    const { solid: geometry } = modelGeometry('rostrum', detail, buildRostrum)
    this.solid.shelter(geometry)
    const mesh = new Mesh(geometry, this.solid.material)
    mesh.castShadow = mesh.receiveShadow = true
    this.group.add(mesh)
    this.group.visible = false
  }

  /** Brings it up for some seconds. Returns whether it is still there for the same speech. */
  raise(now: number, { at, half, out: [x, z] }: Ground, seconds: number, { still, low }: { still: boolean; low: boolean }): () => boolean {
    const ends = now + seconds
    const turn: Turn = { from: now, ends, still, voice: { from: now, ends: now } }
    this.turn = turn
    const { beside, size } = low ? LOW : USUAL
    const away = half + beside
    this.group.position.set(at.x + x * away, 0, at.z + z * away)
    this.group.rotation.y = Math.atan2(-x, -z)
    this.group.scale.setScalar(size)
    this.advance(now)
    return () => this.turn === turn && turn.ends === ends
  }

  /** Where the microphone is once the stage is up. */
  get mouth() { return this.group.position.clone().setY(MOUTH * this.group.scale.y) }

  /** Lights the microphone for as long as something is said into it. */
  speak(now: number, seconds: number) {
    if (this.turn) this.turn.voice = { from: now, ends: now + seconds }
  }

  /** Goes down early, for something greater. */
  leave(now: number) {
    if (this.turn) this.turn.ends = Math.min(this.turn.ends, now + (this.turn.still ? 0 : RISES))
  }

  advance(now: number) {
    if (this.turn && now >= this.turn.ends) this.turn = null
    this.group.visible = this.turn !== null
    if (!this.turn) return
    const { from, ends, still, voice } = this.turn
    const up = Math.min(MathUtils.smoothstep(now - from, 0, RISES), MathUtils.smoothstep(ends - now, 0, RISES))
    this.group.position.y = still ? 0 : (up - 1) * DEPTH
    const said = MathUtils.clamp((now - voice.from) / Math.max(0.01, voice.ends - voice.from), 0, 1)
    this.solid.lamps.value = up * (still ? 1 : LISTENING + (1 - LISTENING) * Math.sin(Math.PI * said))
  }

  clear() {
    this.turn = null
    this.group.visible = false
  }

  /** The geometry is kept for the next graphics level. */
  dispose() { this.solid.material.dispose() }
}
