import type { Choosing } from './protocol'

/** A made-up report, for tests and for looking at the page without playing a game. */
export const choosingExample: Choosing = {
  id: '3f9c1a7be2045d68',
  score: 74,
  judged: 17,
  enough: 10,
  kinds: [
    { kind: 'deal', judged: 8, stake: 610, lost: 120 },
    { kind: 'haggle', judged: 5, stake: 140, lost: 48 },
    { kind: 'stranger', judged: 2, stake: 22, lost: 21 },
    { kind: 'repair', judged: 1, stake: 58, lost: 32 },
    { kind: 'return', judged: 1, stake: 20, lost: 0 },
  ],
  best: [
    { kind: 'deal', round: 9, title: 'Row of garages', chose: 'You bought it.', mark: 'good', paid: false, words: 'Good decision, bad luck.' },
    { kind: 'haggle', round: 6, title: 'One-bed flat', chose: 'You offered 10% less.', mark: 'good', paid: true, words: 'Good decision, and it paid.' },
    { kind: 'return', round: 12, title: 'Your tax return', chose: 'You sent it and paid.', mark: 'good', paid: true, words: 'Good decision, and it paid.' },
  ],
  worst: [
    { kind: 'stranger', round: 4, title: 'Biscuit Coin', chose: 'You said yes without a check.', mark: 'poor', paid: true, words: 'You got away with that one.' },
    { kind: 'repair', round: 27, title: 'A stain on the ceiling', chose: 'You mended what showed.', mark: 'poor', paid: false, words: 'The clue was in the card.' },
    { kind: 'deal', round: 14, title: 'Soup van', chose: 'You bought it with £3,000 borrowed.', mark: 'poor', paid: false, words: 'The sums were against it.' },
  ],
  clues: { spotted: 7, of: 9 },
  luck: 'On these choices, luck was against you by about two paydays.',
}

/** Too few choices for a score. There may still be something in the lists. */
export const tooFewExample: Choosing = {
  id: '81d0c4f6a92e7b35',
  judged: 3,
  enough: 10,
  kinds: [{ kind: 'deal', judged: 3, stake: 170, lost: 0 }],
  best: [{ kind: 'deal', round: 2, title: 'Hot drinks round', chose: 'You bought it.', mark: 'good', paid: true, words: 'Good decision, and it paid.' }],
  worst: [],
}
