import type { SpaceKind } from '../../net/protocol'
import { nearness, type Change, type Cue } from './cue'
import { ring, type Travel } from './travel'

const DICE = ['dice-roll-one', 'dice-roll-two', 'dice-roll-three']
const TIMBER: ReadonlySet<SpaceKind> = new Set<SpaceKind>(['splurge', 'visit']) // the decked tiles
const LIGHTER_STEP = 1.35 // the same tap, pitched up, for something with feet rather than wheels

/** The dice, then the journey in the voice of the piece: engine and tyres, footsteps, or a rush of air. */
export function movementCues(change: Change, travel: Travel): Cue[] {
  const { roll, steps, leaveAt, arriveAt } = travel
  const near = nearness(roll.playerId, change.myId)
  const cues: Cue[] = [{ id: DICE[Math.min(roll.dice.length, 3) - 1], at: 0, gain: near }]
  const [first, ...rest] = roll.dice
  if (rest.length && rest.every((die) => die === first)) cues.push({ id: 'dice-double', at: leaveAt, gain: 0.7 * near })
  if (steps.length && !change.calm) cues.push(...journey(change, travel, near))
  if (passesSomeone(change, travel)) cues.push({ id: 'car-pass', at: (leaveAt + arriveAt) / 2, gain: 0.4 })
  cues.push({ id: 'board-glow', at: arriveAt, gain: 0.5 * near })
  return cues
}

function journey({ after }: Change, { roll, motion, steps, leaveAt, arriveAt }: Travel, near: number): Cue[] {
  if (motion === 'glide' || motion === 'fly') {
    return [{ id: 'camera-move', at: leaveAt, gain: near, rate: motion === 'fly' ? 1.15 : 0.8 }]
  }
  const spaces = ring(after, roll)
  const taps = steps.map(({ space, at }, i) => ({
    id: TIMBER.has(spaces[space].kind) ? 'car-step-timber' : 'car-step',
    at,
    gain: 0.8 * near,
    rate: (motion === 'hop' ? LIGHTER_STEP : 1) * (i % 2 ? 1.04 : 0.97),
  }))
  if (motion === 'hop') return taps
  return [{ id: 'car-start', at: leaveAt, gain: 0.6 * near }, ...taps, { id: 'car-stop', at: arriveAt, gain: 0.7 * near }]
}

function passesSomeone({ after, calm }: Change, { roll, motion, steps }: Travel): boolean {
  if (motion !== 'drive' || calm) return false
  const crossed = steps.slice(0, -1).map((step) => step.space)
  return after.players.some((p) => p.id !== roll.playerId && p.ring === roll.ring && crossed.includes(p.pos))
}
