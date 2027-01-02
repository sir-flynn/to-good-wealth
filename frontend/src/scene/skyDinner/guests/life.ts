import { smoothstep } from '../../../environment/math'
import type { Sway } from '../light/solid'
import { SEATS } from '../seats'
import { PEOPLE } from './people'

/** How somebody holds themselves at one moment: leaning forwards and aside, in parts of their height, and the turn and nod of the head, in radians. */
export interface Hold { ahead: number; aside: number; turn: number; nod: number; arm: number }

/** One after the other holds the table, and the rest look at them. */
const SPEAKS_S = 7
/** The glass goes up once in so many seconds, and stays there a moment. */
const TOAST_S = 26
const SPEAKERS = [3, 7, 1, 5, 0, 4, 8, 2, 6]

const at = (who: number) => SEATS[PEOPLE[who].seat]
/** How far a head has to turn to look at somebody, and no further than a neck allows. */
function towards(who: number, other: number): number {
  const [me, them] = [at(who), at(other)]
  const turn = Math.atan2(them.x - me.x, them.z - me.z) - me.turn
  return Math.max(-0.85, Math.min(0.85, Math.atan2(Math.sin(turn), Math.cos(turn))))
}

function looks(who: number, seconds: number): number {
  const turn = Math.floor(seconds / SPEAKS_S)
  const to = (round: number) => {
    const speaker = SPEAKERS[((round % 9) + 9) % 9]
    if ((who * 5 + round * 3) % 7 === 0) return PEOPLE[who].look[0] // somebody always has their mind elsewhere
    return speaker === who ? towards(who, SPEAKERS[(round + 4) % 9]) * Math.cos(seconds * 0.5 + who) : towards(who, speaker)
  }
  const late = who * 0.17
  return to(turn - 1) + (to(turn) - to(turn - 1)) * smoothstep(late, late + 1.6, seconds - turn * SPEAKS_S)
}

/** `life` is from the level: nobody moves, or they lean and turn, or raise a glass as well. */
export function holdAt(who: number, seconds: number, life: 0 | 1 | 2): Hold {
  const { look: [turn, nod], toast } = PEOPLE[who]
  if (!life) return { ahead: 0, aside: 0, turn, nod, arm: 0 }
  const own = who * 2.1
  const up = (seconds + 4) % TOAST_S
  return {
    ahead: 0.05 * Math.sin(seconds * (0.31 + who * 0.013) + own) + 0.012 * Math.sin(seconds * 1.3 + own),
    aside: 0.04 * Math.sin(seconds * (0.23 + who * 0.011) + own * 2),
    turn: looks(who, seconds) * 0.8,
    nod: nod + 0.05 * Math.sin(seconds * 0.9 + own) + 0.03 * Math.sin(seconds * 2.3 + own),
    arm: toast && life > 1 ? 0.5 * smoothstep(2, 3.4, up) * (1 - smoothstep(6, 7.6, up)) : 0,
  }
}

export function move(sway: Sway, seconds: number, life: 0 | 1 | 2) {
  PEOPLE.forEach((_, who) => {
    const { ahead, aside, turn, nod, arm } = holdAt(who, seconds, life)
    sway.uSway.value[who].set(ahead, aside, turn, nod)
    sway.uFacing.value[who].z = arm
  })
}
