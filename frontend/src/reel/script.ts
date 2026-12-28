import type { MomentName } from './moments'
import type { ShotName } from './shots'

export interface Beat {
  /** The state of the game on the board. */
  show: MomentName
  shot: ShotName
  words: string
  /** How long the words stay, from when the dice and the piece have come to rest. */
  ms: number
  /** Goes on by itself, even for somebody who is going line by line. */
  brief?: boolean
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
  /** Said beside the card, to somebody who may not know that it works. */
  nudge?: string
  /** The button on the card that the reel presses itself at the end. Without one, no answer is hinted at more than another. */
  presses?: 'first' | 'last'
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
      show: 'start', shot: 'start', table: true, words: 'Everybody starts in The Grind. Your roll.', ms: 4200,
      nudge: 'Go on, press it. It works.', presses: 'first',
      ask: { answers: { roll: [] }, idle: 'roll' },
    },
    { show: 'landed', shot: 'start', table: true, meanwhile: 'Round you go.', words: 'Payday. Now, what to do with it?', ms: 1400, presses: 'first' },
  ],
  [
    {
      show: 'timeshare', shot: 'deal', table: true, words: 'Two weeks in February, for ever. Your call.', ms: 6000,
      ask: {
        idle: 'leave',
        answers: {
          leave: [{ show: 'timeshare', shot: 'deal', table: true, words: 'Similar ones sell for £4,000. Leave it.', ms: 3000, presses: 'last' }],
          buy: [
            { show: 'timeshareBought', shot: 'deal', table: true, words: 'You own February. It costs you £70 a month.', ms: 2800 },
            { show: TEMPTED, shot: 'deal', cut: 'undo', words: 'Have your £5,000 back. Just this once.', ms: 2200 },
          ],
          done: [{ show: TEMPTED, shot: 'deal', words: 'Well spotted. Similar ones sell for £4,000.', ms: 2600 }],
          'haggle 14400': haggled('timeshareHaggled'),
          'haggle 4000': haggled('timeshareLowball'),
        },
      },
    },
  ],
  [
    { show: 'trailer', shot: 'stall', table: true, meanwhile: 'Your next turn.', words: 'This one pays you every month.', ms: 2600, presses: 'first' },
    { show: 'trailerBought', shot: 'stall', table: true, words: '£380 a month, even while you sleep.', ms: 2300 },
  ],
  [
    {
      show: 'bell', shot: 'bell', cut: 'later', sky: 0.42, table: true, words: 'Some turns later, toasties are big business.', ms: 3800, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'bell', shot: 'bell', words: 'Modest. Let us say you rang it.', ms: 2000 }] },
      },
    },
    { show: 'bellRung', shot: 'bell', words: '£60,000, and the trailer still pays you.', ms: 2700 },
  ],
  [
    { show: 'laundrette', shot: 'corner', table: true, meanwhile: 'Marlowe is after a lake cabin. Keep up.', words: 'Once your deals pay your bills, you are out.', ms: 3000, presses: 'first' },
    { show: 'laundretteBought', shot: 'corner', table: true, words: '£1,650 a month comes in. £1,100 goes out.', ms: 2300 },
    { show: 'escaped', shot: 'terrace', words: 'Welcome to The Good Life.', ms: 3600 },
  ],
  [
    {
      show: 'dinner', shot: 'dinner', table: true, meanwhile: 'Two dice out here.', words: 'Money alone will not win. Go to dinner.', ms: 3600, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dinner', shot: 'dinner', words: 'Nobody got a castle by staying in.', ms: 2000 }] },
      },
    },
    { show: 'dined', shot: 'dinner', words: 'The castle takes ten stamps. You have two.', ms: 2800 },
  ],
  [
    { show: 'nearly', shot: 'front', cut: 'later', sky: 0.68, table: true, words: 'Five hotels and eight stamps later.', ms: 2400, presses: 'first' },
    {
      show: 'dream', via: 'front', shot: 'castle', table: true, meanwhile: 'Nearly there.', words: 'Enough money. Enough stamps. Go on.', ms: 3800, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dream', shot: 'castle', words: 'It has waited long enough.', ms: 2000 }] },
      },
    },
    { show: 'dreamBought', shot: 'castle', words: 'It is yours. Somebody has already lit the fires.', ms: 3800 },
  ],
  [
    { show: 'dreamBought', shot: 'bay', words: 'Your rival has at least eight rounds to catch you.', ms: 1200 },
    { show: 'problem', shot: 'terrace', cut: 'later', table: true, words: 'Five hotels, and only you have the key.', ms: 1800 },
    { show: 'world', shot: 'bay', cut: 'later', words: 'Then the clever machines let everybody down.', ms: 1600 },
    { show: 'won', shot: 'bay', meanwhile: 'The last round.', words: '170 points to 166. You win.', ms: 2800 },
  ],
]
