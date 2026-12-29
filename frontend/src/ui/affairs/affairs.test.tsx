import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import type { Card } from '../../net/protocol'
import { CardActions } from '../card/CardActions'
import { cardMoves } from '../logic/cardMoves'
import { player, state } from '../logic/testState'

const mending = { answers: ['Mend the roof', 'Paint the ceiling', 'Leave it'], costs: [100, 20, 0] }
const cards: [string, Partial<Card>][] = [
  ['Leave it', { kind: 'repair', repair: mending }],
  ['Leave it', { kind: 'car', car: mending }],
  ['Walk away', { kind: 'casino', casino: { bets: [], stakes: [100], spins: 4, table: 0, net: 0 } }],
  ['Keep it running', { kind: 'last' }],
]

it.each(cards)('always has a way out: %s', (words, patch) => {
  const me = player()
  const card = { id: 'c1', title: '', body: '', ...patch } as Card
  const now = state([me], { phase: 'card', turnId: me.id, waiting: [me.id], card })
  const html = renderToStaticMarkup(<CardActions card={card} state={now} me={me} moves={cardMoves(card, now, me)} act={() => {}} busy={false} />)
  expect(html).toContain(words)
})
