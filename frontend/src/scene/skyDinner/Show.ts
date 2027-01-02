import { type PerspectiveCamera, PCFShadowMap, type WebGLRenderer } from 'three'
import { useGame } from '../../net/store'
import { type Preset, qualityOf } from '../../settings/quality'
import { hasLittleRoom, useSettings } from '../../settings/store'
import { director, type Visit } from '../camera/director'
import { type Insets, NO_INSETS } from '../camera/framing'
import { inLook } from '../change/look'
import { compileFor, elsewhere, nextTask } from '../compile'
import { type Finish, fetched, finishes } from '../effects/finishing'
import { giveWay } from '../pace/backlog'
import { holdJudgement } from '../pace/FrameTimes'
import { whileMoving } from '../pace/leases'
import { type Act, stage } from '../stage/stage'
import { useDots } from '../stage/thrift'
import { DinnerScene } from './DinnerScene'
import { endEvening, leaveDinner, useEvening } from './evening'
import { Journey } from './Journey'
import { LEVELS } from './levels'
import { VEIL_S } from './plan'
import { Veil } from './Veil'

export interface Canvas { width: number; height: number; /** Dots for each point of the page. */ ratio: number }

/** What the page covers changes at once, and the picture makes room for it in about this long. */
const MAKES_ROOM_S = 0.55
const LONGEST_STEP_S = 0.1

/** How much a window is a tall one. */
export const tallness = (width: number, height: number) => Math.min(1, Math.max(0, (1.35 - width / height) / 0.6))

/** The level of this evening. A phone, and a card that has had to let go of dots, draw no more than Medium. The light in the air of the top level is of the board's own evening, and is left out. */
function levelNow(): { level: keyof typeof LEVELS; look: Preset } {
  const shown = useSettings.getState().shownQuality
  const level = shown !== 'low' && (hasLittleRoom || useDots.getState().kept < 1) ? 'medium' : shown
  return { level, look: { ...qualityOf(level), lighting: level === 'low' ? 'simple' : 'full', oversample: 1 } }
}

/** One evening from the first piece of the scene to the last thing that is let go of. */
export class Show implements Act {
  private readonly visit: Visit
  private readonly journey = new Journey()
  private readonly veil = new Veil()
  private readonly tell = whileMoving('dinner')
  private readonly level = levelNow()
  private scene: DinnerScene | null = null
  private finish: Finish | null = null
  private leaveStage: (() => void) | null = null
  private ended = false
  private home = false
  private drawnAs = ''
  private cover: Insets | null = null
  private readonly stopWatching: () => void

  constructor(private readonly gl: WebGLRenderer, private readonly size: () => Canvas) {
    this.visit = director.ask({ kind: 'dinner' }, 'asked')
    void this.visit.ended.then((how) => { if (how === 'overruled' && !this.home) this.end() })
    const lost = () => this.end({ lost: true })
    gl.domElement.addEventListener('webglcontextlost', lost)
    const stopGame = useGame.subscribe(({ state }, before) => { if (state?.phase !== before.state?.phase && state?.phase === 'over') leaveDinner() })
    this.stopWatching = () => {
      gl.domElement.removeEventListener('webglcontextlost', lost)
      stopGame()
    }
    void this.make()
  }

  private async make() {
    const { gl, level: { level, look } } = this
    const takeBack = giveWay(gl)
    const judgeAgain = holdJudgement() // heavy for a while, which says nothing of how the machine copes with the board
    try {
      const scene = this.scene = await DinnerScene.make(LEVELS[level], async () => {
        await nextTask()
        if (this.ended) throw new Error('Nobody is going any more')
      })
      const camera: PerspectiveCamera = scene.camera
      scene.live(0)
      if (finishes(look) && fetched.compose) this.finish = fetched.compose(gl, scene.scene, camera, look)
      const wanted = () => !this.ended
      await inLook(gl, look, () => compileFor(this.finish ? elsewhere : null, gl, scene.scene, camera, null, wanted))
      await this.finish?.compile(camera, elsewhere, wanted)
      await inLook(gl, look, () => compileFor(null, gl, this.veil.scene, this.veil.camera, null, wanted))
      if (this.ended) return this.letGo()
      useEvening.setState({ stage: 'up' })
      this.leaveStage = stage.take(this)
    } catch (error) {
      if (!this.ended) console.warn('There is no dinner:', error)
      this.end({ failed: true })
      this.letGo() // whatever was made after it had ended
    } finally {
      judgeAgain()
      takeBack()
    }
  }

  draw(gl: WebGLRenderer, delta: number, drawBoard: (delta: number) => void) {
    const wishes = useEvening.getState()
    const { stage: now, board, veil, moving, over } = this.journey.step(Math.min(LONGEST_STEP_S, delta), this.home ? { stage: 'home', skip: false, hurry: true } : wishes)
    this.tell(moving)
    if (board) drawBoard(delta)
    else this.drawEvening(gl, delta, wishes.cover)
    if (veil > 0) this.veil.lay(gl, veil)
    if (now === 'home' && board && !this.home) this.arriveHome()
    else if (!this.home && now !== wishes.stage) useEvening.setState({ stage: now })
    if (over) this.end()
  }

  private drawEvening(gl: WebGLRenderer, delta: number, wanted: Insets | null) {
    const { scene, finish } = this
    if (!scene) return
    const { width, height, ratio } = this.size()
    const as = `${width} ${height} ${ratio}`
    if (finish && as !== this.drawnAs) finish.resize(width, height, ratio, 1)
    this.drawnAs = as
    const k = 1 - Math.exp(-delta / MAKES_ROOM_S * 2.4)
    const from = this.cover ?? NO_INSETS
    const to = wanted ?? NO_INSETS
    const ease = (edge: 'top' | 'right' | 'bottom' | 'left') => from[edge] + (to[edge] - from[edge]) * k
    this.cover = { top: ease('top'), right: ease('right'), bottom: ease('bottom'), left: ease('left') }
    const { top, right, bottom, left } = this.cover
    scene.live(this.journey.clock)
    scene.look(this.journey.shot(tallness(width - left - right, height - top - bottom)), width, height, this.cover)
    const { enabled, type } = gl.shadowMap
    Object.assign(gl.shadowMap, { enabled: LEVELS[this.level.level].shadows > 0, type: PCFShadowMap })
    try {
      if (finish) finish.draw(scene.scene, delta)
      else gl.render(scene.scene, scene.camera)
    } finally {
      Object.assign(gl.shadowMap, { enabled, type })
    }
  }

  /** The board is drawn again, and the page has it back while the veil still opens. */
  private arriveHome() {
    this.home = true
    setTimeout(() => this.end(), 3 * VEIL_S * 1000) // also if the canvas went meanwhile, and nothing is drawn any more
    this.visit.end()
    endEvening()
  }

  /** Ends it here and now, whatever there is of it. Once more without harm. */
  end(how: { failed?: boolean; lost?: boolean } = {}) {
    if (this.ended) return
    this.ended = true
    this.leaveStage?.()
    this.tell(false)
    this.stopWatching()
    this.visit.end()
    if (!this.home) endEvening(how)
    const idle = globalThis.requestIdleCallback ?? ((work: () => void) => setTimeout(work, 200))
    if (this.leaveStage) idle(() => this.letGo())
  }

  dropped() { this.end({ lost: true }) }

  /** Whoever goes while the veil opens is home already, and it may end by itself. */
  get isHome() { return this.home }

  private letGo() {
    this.finish?.dispose()
    this.scene?.dispose()
    this.veil.dispose()
    this.finish = this.scene = null
  }
}
