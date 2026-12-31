import { defaultView, dreamView, type Insets, type View } from '../scene/camera/framing'
import type { Shot } from '../scene/camera/shot'
import { DICE_DECK, DREAM_PLOTS, GLOBE, standingOn, tileOf, type Vec3 } from '../scene/layout'
import type { Ring } from '../net/protocol'

export type ShotName = 'castle' | 'start' | 'deal' | 'stall' | 'bell' | 'corner' | 'terrace' | 'dinner' | 'front' | 'bay'

export interface Frame { width: number; height: number; insets: Insets }

const RAD = Math.PI / 180
const CASTLE = DREAM_PLOTS[5]
const CASTLE_AT = standingOn(CASTLE, 'alpine-winter').position
const CASTLE_TOP = 2.6
const SKY = 0.27
const LOW = 14 * RAD

const PIECE_ROOM = 1.1

/** Some spaces, with room for a piece on each. */
const spaces = (ring: Ring, ...positions: number[]) => positions.flatMap((pos) => {
  const [x, y, z] = tileOf(ring, pos).position
  return [-PIECE_ROOM, PIECE_ROOM].map((side): Vec3 => [x + side, y, z])
})

/** Looks at the middle of some points and takes them all in, from an angle in degrees, 0 being the front. */
function lookAt(points: Vec3[], turn: number, up: number, more: Partial<View> = {}): View {
  const middle = (axis: number) => {
    const along = points.map((point) => point[axis])
    return (Math.min(...along) + Math.max(...along)) / 2
  }
  const centre: Vec3 = [middle(0), 0.3, middle(2)]
  return {
    azimuth: turn * RAD,
    elevation: up * RAD,
    centre,
    points: points.map(([x, y, z]): Vec3 => [x - centre[0], y - centre[1], z - centre[2]]),
    nearest: 5,
    sink: 0.2,
    ...more,
  }
}

/** A space with the paving around it, for a piece to stand on or travel to. */
function around(ring: Ring, pos: number, reach: number, turn: number, up: number): View {
  const [x, , z] = tileOf(ring, pos).position
  return lookAt([[x - reach, 0.3, z - reach], [x + reach, 0.3, z + reach], [x - reach, 0.3, z + reach], [x + reach, 0.3, z - reach]], turn, up)
}

const dice: Vec3[] = [-1, 1].map((side) => [DICE_DECK.x + (side * DICE_DECK.width) / 2, DICE_DECK.top, DICE_DECK.z])
const globe: Vec3[] = [-1, 1].map((side) => [GLOBE.position[0] + side * GLOBE.radius, GLOBE.centre + GLOBE.radius + 0.5, GLOBE.position[2]])
const castle = [[-2.4, 0, 0], [2.4, 0, 0], [0, 0, -2.4], [0, 0, 2.4], [0, CASTLE_TOP, 0]].map(([x, y, z]): Vec3 => [CASTLE_AT[0] + x, y, CASTLE_AT[2] + z])
const terrace: Vec3[] = [[-6.3, 0, 5.1], [6.3, 0, 5.1], [-6.3, 0, -5.1], [6.3, 0, -5.1]]

/** Fireworks open in the top fifth of this: clear of the words, which are to the left on a wide window and above on a tall one. */
const overTheHorizon = (width: number, height: number, insets: Insets): Insets => (height > width
  ? { ...insets, top: height * 0.155, bottom: height * 0.345 }
  : { ...insets, top: 0, left: Math.max(insets.left, width * 0.32) })

/** Every place the camera goes. From high up on an upright phone, where the picture is a tall one, and lower down on a wide window. */
export function shotFor(name: ShotName, { width, height, insets }: Frame): Shot {
  const tall = height > width
  const up = (wide: number, phone: number) => (tall ? phone : wide)
  const on = (view: View, seconds: number, more: Partial<Shot> = {}): Shot => ({ view, insets, seconds, ...more })
  /** Behind a card known to be a short one. */
  const behind = (most: number): Insets => ({ ...insets, bottom: Math.min(insets.bottom, most) })
  const display = { headroom: height * SKY, fireworks: overTheHorizon(width, height, insets) }
  switch (name) {
    case 'castle': return on(dreamView(CASTLE, 'alpine-winter'), 2.8, { creep: 0.012, insets: behind(350) })
    case 'start': return on(lookAt([...spaces('inner', 13, 17), ...dice], 20, up(30, 50)), 2.6)
    case 'deal': return on(around('inner', 17, 1.7, 24, up(24, 46)), 2, { creep: 0.018 })
    case 'stall': return on(around('inner', 19, 1.9, 6, up(24, 46)), 2, { follow: true, creep: 0.014 })
    case 'bell': return on(around('inner', 21, 1.8, -12, up(16, 42)), 2.4, { creep: 0.014 })
    case 'corner': return on(around('inner', 1, 2.1, -20, up(26, 46)), 2.4, { follow: true, creep: 0.014 })
    case 'terrace': {
      const whole = defaultView(width, height, insets)
      return tall ? on(whole, 3.2) : on({ ...whole, elevation: LOW }, 3.2, display) // looking down, the dark water nearby is the best place for them
    }
    case 'dinner': return on(lookAt([...spaces('outer', 1, 3), ...globe], -14, up(22, 42)), 2.6, { creep: 0.01, insets: behind(350) })
    case 'front': return on(lookAt([...spaces('outer', 23, 28), ...castle], up(62, 82), up(13, 22)), 2.4, { creep: 0.03, insets: behind(270) }) // along the row, with the castle at the end of it
    case 'bay': return on(lookAt([...terrace, ...castle], -20, up(15, 17), { sink: up(0.9, 0.35) }), 4.2, { creep: 0.004, ...display })
  }
}
