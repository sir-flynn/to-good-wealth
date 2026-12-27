import type { MomentName } from './moments'
import type { ShotName } from './shots'

export interface Beat {
  /** The state of the game on the board. */
  show: MomentName
  shot: ShotName
  words: string
  /** How long the words stay, from when the dice and the piece have come to rest. */
  ms: number
  /** Where the camera is, and what is said, until they do. */
  via?: ShotName
  meanwhile?: string
  /** The card and the money are out. */
  table?: boolean
  /** Goes to another moment without playing what lies between: some turns later, or back to undo something. */
  cut?: 'later' | 'undo'
  /** The time of day after a cut, from 0 to 1 as in environment/clock.ts. */
  sky?: number
  /** The viewer may press the card, and each answer has beats of its own. With no answer, the reel gives the idle one. */
  ask?: { answers: Record<string, Beat[]>; idle: string }
  /** The reel presses the card itself at the end. */
  presses?: boolean
}

/** One segment along the top. */
export type Scene = Beat[]

const TEMPTED = 'timeshareLeft'
const haggled = (show: MomentName): Beat[] => [
  { show, shot: 'deal', table: true, words: 'A cheaper bad deal is still a bad deal.', ms: 3000 },
  { show: TEMPTED, shot: 'deal', words: 'You leave it. Very wise.', ms: 2000 },
]

/** What the reel shows and says. script.test.ts holds every figure in it to the states on the board. */
export const SCENES: Scene[] = [
  [
    { show: 'start', shot: 'castle', words: 'You make coffee. You dream of a castle.', ms: 3400 },
  ],
  [
    {
      show: 'start', shot: 'start', table: true, words: 'Everybody starts in The Grind. Roll.', ms: 3200,
      ask: { answers: { roll: [] }, idle: 'roll' },
    },
    { show: 'landed', shot: 'start', table: true, meanwhile: 'Round you go.', words: 'Payday. Now, what to do with it?', ms: 1400, presses: true },
  ],
  [
    {
      show: 'timeshare', shot: 'deal', table: true, words: 'Two weeks in February, for ever. Tempted?', ms: 4200,
      ask: {
        idle: 'buy',
        answers: {
          buy: [
            { show: 'timeshareBought', shot: 'deal', table: true, words: 'You own February. It costs you £70 a month.', ms: 2800 },
            { show: TEMPTED, shot: 'deal', cut: 'undo', words: 'This is a rehearsal, so February goes back.', ms: 1900 },
          ],
          done: [{ show: TEMPTED, shot: 'deal', words: 'Well spotted. Similar ones sell for £4,000.', ms: 3000 }],
          'haggle 14400': haggled('timeshareHaggled'),
          'haggle 4000': haggled('timeshareLowball'),
        },
      },
    },
  ],
  [
    { show: 'trailer', shot: 'stall', table: true, meanwhile: 'Your next turn.', words: 'This one pays you every month.', ms: 2600, presses: true },
    { show: 'trailerBought', shot: 'stall', table: true, words: '£380 a month, even while you sleep.', ms: 2300 },
  ],
  [
    {
      show: 'bell', shot: 'bell', cut: 'later', sky: 0.42, table: true, words: 'Some turns later, toasties are big business.', ms: 3800,
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'bell', shot: 'bell', words: 'Modest. Let us say you rang it.', ms: 2000 }] },
      },
    },
    { show: 'bellRung', shot: 'bell', words: '£60,000, and you still own the trailer.', ms: 2700 },
  ],
  [
    { show: 'laundrette', shot: 'corner', table: true, meanwhile: 'Round again.', words: 'Once your deals pay your bills, you are out.', ms: 3000, presses: true },
    { show: 'laundretteBought', shot: 'corner', table: true, words: '£1,650 a month comes in. £1,100 goes out.', ms: 2300 },
    { show: 'escaped', shot: 'terrace', words: 'Welcome to The Good Life.', ms: 4000 },
  ],
  [
    {
      show: 'dinner', shot: 'dinner', table: true, meanwhile: 'Two dice out here.', words: 'Money alone will not win. Go to dinner.', ms: 3600,
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dinner', shot: 'dinner', words: 'Nobody got a castle by staying in.', ms: 2000 }] },
      },
    },
    { show: 'dined', shot: 'dinner', words: 'The castle takes ten stamps. You have two.', ms: 2800 },
  ],
  [
    { show: 'nearly', shot: 'front', cut: 'later', sky: 0.68, table: true, words: 'Eight stamps later, one payday to go.', ms: 1900, presses: true },
    {
      show: 'dream', via: 'front', shot: 'castle', table: true, meanwhile: 'Nearly there.', words: 'Enough money. Enough stamps. Go on.', ms: 3800,
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dream', shot: 'castle', words: 'It has waited long enough.', ms: 2000 }] },
      },
    },
    { show: 'dreamBought', shot: 'castle', words: 'It is yours. Somebody has already lit the fires.', ms: 4800 },
  ],
  [
    { show: 'won', shot: 'bay', words: 'At least eight more rounds, then most points wins.', ms: 1300 },
    { show: 'won', shot: 'bay', words: '167 points to 163. You win.', ms: 2800 },
  ],
]
