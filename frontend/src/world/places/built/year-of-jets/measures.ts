import type { Spot } from '../../kit/building/Faces'

// A private airfield in metres, from the brief: what its builders have told of the hangars and the terminal, and proportions read from
// photographs. The axes are turned so that the hangars lie along u: u runs to 35 degrees, v to 125, which is the way their doors face.

export const TURN = 55
const RAD = Math.PI / 180
/** The spot so many metres off the jet's place in a true direction, in degrees from north. */
export const from = (bearing: number, away: number): Spot => [Math.cos((bearing - 35) * RAD) * away, Math.sin((bearing - 35) * RAD) * away]

/** The bench by which somebody stands who looks out of the hangar. */
export const BENCH: Spot = [-82.2, -16.9]

/** The concrete is level at nought, and the land under and beside it a hand lower. */
export const GRASS = -0.1
/** A height over the concrete, as a camera or a strong lamp gives it: over the land under it. */
export const over = (y: number) => y - GRASS

/** The line of the hangar doors, and the end of the first row that is nearest to the jet. */
export const [DOORS, NEAREST] = [-5.2, -19.3]
/** From bay to bay: how wide an arch and the offices between two are, where arches spring, and their crowns. */
export const ARCH = { wide: 97, between: 8, spring: 9, crown: 22, deep: 48, out: 2.5 }
export const ROW_TWO = { from: -386, wide: 88, deep: 52 }

/** Which way the jet points on its stand, as a turn about the vertical, and where its middle is. */
export const JET = { at: [-2, 14] as Spot, turn: -26 * RAD }
/** A spot by the jet: so far to its left, and so far ahead of its middle. */
export const byJet = (left: number, ahead: number): Spot => [JET.at[0] + left * Math.cos(JET.turn) + ahead * Math.sin(JET.turn), JET.at[1] - left * Math.sin(JET.turn) + ahead * Math.cos(JET.turn)]

/** The smaller jet on the next stand. */
export const NEXT = { at: [-82, 18] as Spot, turn: 0.15, size: 0.82 }

/** The deck where lunch is laid, before the jet, and which way its chairs look. */
export const LUNCH = { at: [12.2, 34.1] as Spot, turn: 0.34, wide: 3.2, deep: 2 }

/** The middle of the terminal's front, where its two wings meet, and how the two run from there. */
export const TERMINAL = { middle: [31, -12] as Spot, west: 190, east: 153, long: 117, low: 4, high: 13 }
export const TOWER = /* @__PURE__ */ from(195, 590)
/** Where somebody stands who watches the runway, the aircraft that has just left it, and the hares before their feet. */
export const WATCHER: Spot = [-480, 610]
/** And where they stand with a phone held upright, which sees less to either side. */
export const UPRIGHT: Spot = [-510, 632]
const AWAY = Math.atan2(0.883, 0.469)
export const LIFTING = { at: [-548, 517] as Spot, y: 9, turn: AWAY, lean: -0.19 }
export const HARES: readonly { at: Spot; turn: number; up: boolean }[] = [{ at: [-488.6, 598.6], turn: -2.3, up: true }, { at: [-487.3, 597.9], turn: 1.2, up: false }, { at: [-484.4, 594.2], turn: 2.6, up: true }, { at: [-482.9, 599.4], turn: -0.7, up: false }, { at: [-513.2, 622.6], turn: -2.4, up: true }, { at: [-511, 621.4], turn: 1.3, up: false }]
export const POND = /* @__PURE__ */ from(180, 206)
/** Silver skin, seams, concrete, and the plum of the jet's tail. */
export const [SILVER, SKIN, DARK, PLUM, WHITE] = ['#b7bcc0', '#c3c8ca', '#3c4146', '#5a3a6b', '#e6e5e0']

/** An even bend from one spot to another, towards the corner that it rounds. */
export const bend = ([a, b]: Spot, [c, d]: Spot, [e, f]: Spot, steps = 10): Spot[] => Array.from({ length: steps + 1 }, (_, i) => {
  const [t, r] = [i / steps, 1 - i / steps]
  return [a * r * r + 2 * c * r * t + e * t * t, b * r * r + 2 * d * r * t + f * t * t]
})
/** The middle of the taxiway: along the hangars, then round and away to the runway. */
export const taxiway = (steps = 12): Spot[] => [[-760, 78], [-440, 78], ...bend([-140, 78], [-76, 78], [-102, 134], steps), [-345, 664]]
/** The runway: its middle line from end to end, and its breadth. */
export const RUNWAY = { a: [-1290, 122] as Spot, b: [640, 1148] as Spot, wide: 46 }
