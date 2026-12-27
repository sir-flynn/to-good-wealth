import { type Color, Vector3 } from 'three'
import { GOLD, LAMPLIGHT, MAUVE, PLASTER, PLUM, ROSE } from '../colours'
import type { Stage } from '../stage/Stage'
import { between, onSphere, oneOf, times } from './scatter'

export type Firework = 'peony' | 'willow' | 'ring'

const RISE = 0.85
const COLOURS = [LAMPLIGHT, GOLD, ROSE, MAUVE, PLASTER, PLUM]
/** How each opens: share of the usual sparks, how sharply the air slows them, how far they droop, and how long they glow. */
const HABITS = {
  peony: { share: 1.25, drag: 2.7, droop: 0.34, life: 2, tail: 0.13 },
  willow: { share: 0.85, drag: 2.1, droop: 0.42, life: 3.4, tail: 0.42 },
  ring: { share: 0.5, drag: 2.9, droop: 0.26, life: 1.9, tail: 0.1 },
}

interface Launch {
  type: Firework
  at: Vector3
  /** How wide it opens, in the terrace's units. */
  radius: number
  colour?: Color
}

/**
 * Sends one up so that it opens `wait` seconds from now, or as soon after as is safe. Where it goes is asked only as it leaves, so that it
 * suits wherever the camera has got to.
 */
export function firework(stage: Stage, wait: number, launch: () => Launch) {
  const opens = stage.pace.book(stage.now + Math.max(wait, RISE))
  if (opens === null) return
  stage.after(opens - RISE - stage.now, () => {
    const it = { colour: oneOf(COLOURS), ...launch() }
    climb(stage, it)
    open(stage, it)
  })
}

function climb(stage: Stage, { at, radius }: Launch) {
  const drag = 1.6
  const from = new Vector3(at.x + between(-0.4, 0.4), Math.min(0.1, at.y), at.z)
  const velocity = at.clone().sub(from).multiplyScalar(drag / (1 - Math.exp(-drag * RISE)))
  stage.spark({ from, velocity, life: RISE, drag, tail: 0.16, size: radius * 0.035, colour: GOLD })
}

function open(stage: Stage, { type, at, radius, colour = GOLD }: Launch) {
  const { share, drag, droop, life, tail } = HABITS[type]
  const count = Math.round(stage.shell * share)
  const second = type === 'peony' ? oneOf([PLASTER, GOLD, colour]) : colour
  const tilt = new Vector3(between(-0.6, 0.6), 1, between(-0.6, 0.6)).normalize()
  const side = new Vector3(1, 0, 0).cross(tilt).normalize()
  const other = tilt.clone().cross(side)
  times(count, i => {
    const inner = type === 'peony' && i % 4 === 0
    const angle = (i / count) * Math.PI * 2
    const way = type === 'ring' ? side.clone().multiplyScalar(Math.cos(angle)).addScaledVector(other, Math.sin(angle)) : onSphere(i, count)
    const reach = radius * (inner ? 0.5 : between(0.9, 1.04))
    stage.spark({
      from: at, velocity: way.multiplyScalar(reach * drag), wait: RISE, life: life * between(0.78, 1.1), drag, fall: radius * droop * drag, tail,
      size: radius * (type === 'willow' ? 0.022 : 0.034), colour: type === 'willow' ? GOLD : inner ? second : colour, shape: type === 'willow' || i % 3 === 0 ? 'twinkle' : 'spark',
    })
  })
  // the air round it takes a little of the colour, gently enough never to be a flash
  stage.spark({ from: at, velocity: new Vector3(), wait: RISE, life: 1.5, size: radius * 2.6, tail: 0.2, shape: 'glow', colour: colour.clone().multiplyScalar(type === 'ring' ? 0.05 : 0.09) })
}
