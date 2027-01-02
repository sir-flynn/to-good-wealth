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
  /** What lies on the table: your things, or the dice or a card as well. */
  table?: 'things' | 'move'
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
  { show, shot: 'deal', table: 'move', words: 'Cheaper, and just as much goes out each month.', ms: 3000 },
  { show: TEMPTED, shot: 'deal', table: 'things', words: 'You leave it. Very wise.', ms: 2000 },
]

/** What the reel shows and says. script.test.ts holds every figure in it to the states on the board. */
export const SCENES: Scene[] = [
  [
    { show: 'start', shot: 'castle', words: 'You make coffee. You dream of a castle.', ms: 3000 },
  ],
  [
    {
      show: 'start', shot: 'start', table: 'move', words: 'Everybody starts in The Grind. Your roll.', ms: 4000,
      nudge: 'Go on, press it. It works.', presses: 'first',
      ask: { answers: { roll: [] }, idle: 'roll' },
    },
    { show: 'landed', shot: 'start', table: 'move', meanwhile: 'Round you go.', words: 'Payday. Now, what to do with it?', ms: 1800, presses: 'first' },
  ],
  [
    {
      show: 'timeshare', shot: 'deal', table: 'move', words: 'Two weeks in February, for ever. Your call.', ms: 5400,
      ask: {
        idle: 'leave',
        answers: {
          leave: [{ show: 'timeshare', shot: 'deal', table: 'move', words: 'Similar ones sell for £4,000. Leave it.', ms: 3000, presses: 'last' }],
          buy: [
            { show: 'timeshareBought', shot: 'deal', table: 'move', words: 'You own February. It costs you £70 a month.', ms: 2800 },
            { show: TEMPTED, shot: 'deal', table: 'things', cut: 'undo', words: 'Have your £5,000 back. Just this once.', ms: 2200 },
          ],
          done: [{ show: TEMPTED, shot: 'deal', table: 'things', words: 'Well spotted. Similar ones sell for £4,000.', ms: 2600 }],
          'haggle 14400': haggled('timeshareHaggled'),
          'haggle 4000': haggled('timeshareLowball'),
        },
      },
    },
  ],
  [
    { show: 'trailer', shot: 'stall', table: 'move', meanwhile: 'Your next turn.', words: 'Take what goes out from what comes in.', ms: 2600, presses: 'first' },
    { show: 'trailerBought', shot: 'stall', table: 'move', words: '£420 a month, even while you sleep.', ms: 2300 },
  ],
  [
    {
      show: 'bell', shot: 'bell', cut: 'later', sky: 0.42, table: 'move', words: 'Some turns later, toasties are big business.', ms: 3800, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'bell', shot: 'bell', table: 'things', words: 'Modest. Let us say you rang it.', ms: 2000 }] },
      },
    },
    { show: 'bellRung', shot: 'bell', table: 'things', words: '£60,000, and the trailer still pays you.', ms: 2700 },
  ],
  [
    { show: 'laundrette', shot: 'corner', table: 'move', meanwhile: 'Marlowe is after a lake cabin. Keep up.', words: 'Once your deals pay your bills, you are out.', ms: 3000, presses: 'first' },
    { show: 'laundretteBought', shot: 'corner', table: 'move', words: '£1,910 a month comes in. £1,100 goes out.', ms: 2300 },
    { show: 'escaped', shot: 'terrace', words: 'Welcome to The Good Life.', ms: 3000 },
  ],
  [
    {
      show: 'dinner', shot: 'dinner', table: 'move', meanwhile: 'Two dice out here.', words: 'Money alone will not win. Go to dinner.', ms: 3600, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dinner', shot: 'dinner', table: 'things', words: 'Nobody got a castle by staying in.', ms: 2000 }] },
      },
    },
    { show: 'dined', shot: 'dinner', table: 'things', words: 'The castle takes ten stamps. You have two.', ms: 2800 },
  ],
  [
    { show: 'nearly', shot: 'front', cut: 'later', sky: 0.68, table: 'move', words: 'Five hotels and eight stamps later.', ms: 2400, presses: 'first' },
    {
      show: 'dream', via: 'front', shot: 'castle', table: 'move', meanwhile: 'Nearly there.', words: 'Enough money. Enough stamps. Go on.', ms: 3200, presses: 'first',
      ask: {
        idle: 'buy',
        answers: { buy: [], done: [{ show: 'dream', shot: 'castle', words: 'It has waited long enough.', ms: 2000 }] },
      },
    },
    { show: 'dreamBought', shot: 'castle', words: 'It is yours. Somebody has already lit the fires.', ms: 3300 },
  ],
  [
    { show: 'dreamBought', shot: 'bay', words: 'First to 80 points calls the last lap.', ms: 2000 },
    { show: 'problem', shot: 'terrace', cut: 'later', table: 'move', words: 'Five hotels, and only you have the key.', ms: 2800 },
    { show: 'world', shot: 'bay', cut: 'later', table: 'things', words: 'Then nobody anywhere can pay for anything.', ms: 2300 },
    { show: 'won', shot: 'bay', meanwhile: 'The last round.', words: '114 points to 107. You win.', ms: 2800 },
  ],
]
