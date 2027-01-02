import { Color, Vector3 } from 'three'
import { audio } from '../../../audio'
import { applauseGain, courseOf, phraseCue } from '../../../audio/director/speech'
import { useGame } from '../../../net/store'
import type { Spot } from '../../spaces'
import type { Celebration } from '../celebration'
import { LAMPLIGHT, PLASTER } from '../colours'
import type { Stage } from '../stage/Stage'
import { groundOf } from './ground'
import { between, oneOf, times } from './scatter'

const SPOKEN = 0.85
const GREATER: ReadonlySet<Celebration['kind']> = new Set<Celebration['kind']>(['bell', 'escape', 'legacy', 'dream', 'win'])

/** A speech stops for anything greater. */
export function makeWay(stage: Stage, { kind }: Celebration) {
  if (GREATER.has(kind)) stage.rostrum.leave(stage.now)
}

/** A small stage beside the space, words that nobody can make out, a phrase for each doubling of the gift, and clapping all round. */
export function speech(stage: Stage, spot: Spot, colour: string, phrases: number, mine: boolean) {
  const ground = groundOf(spot)
  const { at, half } = ground
  const { starts, applause, ends } = courseOf(phrases)
  const theirs = new Color(colour).lerp(LAMPLIGHT, 0.3)
  const grand = (0.85 + phrases * 0.05) * (mine ? 1 : 0.85)
  const upFor = stage.raise(ground, ends)
  const { mouth } = stage.rostrum
  const foot = mouth.clone().setY(at.y)
  /** Nobody goes on speaking over how the game ended. */
  const listening = () => {
    if (useGame.getState().state?.phase === 'over') stage.rostrum.leave(stage.now)
    return upFor()
  }
  starts.forEach((start, i) => stage.after(start, () => {
    if (!listening()) return
    const { id, gain } = phraseCue(i, phrases, mine)
    audio.play(id, { gain })
    stage.rostrum.speak(stage.now, SPOKEN)
    light(stage, SPOKEN * 1.7)
    stage.patch({ kind: 'ripple', at: foot, half: half * 1.3 * grand, life: 1.1, colour: LAMPLIGHT, strength: 0.5 })
    times(3 + phrases, () => {
      const velocity = new Vector3(between(-0.35, 0.35), between(0.5, 1), between(-0.35, 0.35))
      stage.spark({ from: mouth, velocity, wait: between(0, SPOKEN * 0.8), life: between(0.8, 1.3), drag: 1.3, size: 0.032, tail: 0.1, colour: theirs, shape: 'twinkle' })
    })
  }))
  stage.after(applause, () => {
    if (!listening()) return
    audio.play('win-applause', { gain: applauseGain(phrases, mine) })
    stage.rostrum.speak(stage.now, ends - applause)
    light(stage, ends - applause)
    clap(stage, at, half * (0.9 + phrases * 0.12), theirs, stage.shell * phrases * 0.24 * grand)
  })
}

/** Lights enough of the air round the microphone for it to be seen on the smallest screen, slowly. It takes its turn with whatever else opens suddenly. */
function light(stage: Stage, seconds: number) {
  const from = stage.rostrum.mouth
  const opens = stage.pace.book(stage.now)
  if (opens === null) return
  const wait = opens - stage.now
  stage.spark({ from, velocity: new Vector3(), wait, life: seconds, size: Math.max(0.7, stage.outlook.sized(0.09, from)), tail: 0.25, shape: 'glow', colour: LAMPLIGHT.clone().multiplyScalar(0.2) })
}

/** Hands going up all round the space, more of them than in time with each other. */
function clap(stage: Stage, at: Vector3, reach: number, theirs: Color, count: number) {
  times(count, () => {
    const angle = between(0, Math.PI * 2)
    const far = reach * between(0.75, 1.25)
    const from = new Vector3(at.x + Math.cos(angle) * far, at.y, at.z + Math.sin(angle) * far)
    stage.spark({
      from, velocity: new Vector3(between(-0.15, 0.15), between(1.7, 2.8), between(-0.15, 0.15)), wait: between(0, 1.4), life: between(0.6, 0.95), drag: 1.2, fall: 4.6,
      size: 0.06, tail: 0.09, colour: oneOf([PLASTER, LAMPLIGHT, theirs]),
    })
  })
}

/** The same stage, lit and standing still for as long as the speech is heard. */
export function stillSpeech(stage: Stage, spot: Spot, phrases: number) {
  const ground = groundOf(spot)
  const { ends } = courseOf(phrases)
  stage.raise(ground, ends)
  light(stage, ends)
  stage.patch({ kind: 'pool', at: ground.at, half: ground.half * 1.1, life: ends, colour: LAMPLIGHT, strength: 0.2 })
}
