import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { honourCues } from '../../audio/director/honours'
import { momentWords } from '../logic/moments'
import { player, race, state } from '../logic/testState'
import { PlayerChip } from '../players/PlayerChip'
import { PlayerRow } from '../players/PlayerRow'
import { PalaceLetter } from './PalaceLetter'
import { PalaceNews } from './PalaceNews'
import { PalaceRule } from './PalaceRule'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const idle = { act: () => {}, busy: false }
const letter = { title: 'Not a bill, for once', body: 'Would you accept a knighthood?', answers: ['Accept, as Sir', 'Accept, as Dame', 'Accept, and use no title', 'Decline'] }
const me = player({ ring: 'outer' })

/** Renders with what only this player has been told. A page rendered to a string sees only what a store began with. */
function told(mine: Mine | null, render: () => string) {
  const begun = useGame.getInitialState()
  begun.mine = mine
  try { return render() } finally { begun.mine = null }
}
const news = (palace: Mine['palace']) => told({ palace }, () => renderToStaticMarkup(<PalaceNews state={state([me])} {...idle} />))

it('has the letter wait on the turn, then what came of it, and otherwise at most a hint', () => {
  expect(news({ letter })).toMatch(/A letter that only you can see.*Not a bill, for once/)
  expect(news({ letter })).not.toContain('knighthood') // until it is opened
  expect(news({ reply: 'You wrote back, kindly.' })).toContain('You wrote back, kindly.')
  expect(news({ near: 'People are saying good things.' })).toContain('good things')
  expect(news(undefined)).toBe('')
})

it('gives every answer the same look, and none of them is guessed', () => {
  const page = renderToStaticMarkup(<PalaceLetter letter={letter} to="Sir Toby" {...idle} />)
  for (const answer of letter.answers) expect(page).toContain(answer)
  expect(new Set([...page.matchAll(/<button[^>]*>/g)].map(([tag]) => tag)).size).toBe(1)
  expect(page).not.toContain('button-primary')
})

it('keeps a medal beside somebody honoured, with a title or without, and shows a long name whole', () => {
  const chip = (patch: Partial<Player>) => renderToStaticMarkup(<PlayerChip player={player(patch)} state={state([player(patch)])} myId="me" />)
  expect(chip({})).not.toContain('Honoured by the Palace')
  expect(chip({ honour: { turn: 3 } })).toContain('Honoured by the Palace')
  expect(chip({ honour: { turn: 3 } })).not.toContain('_titled_')
  expect(chip({ name: 'Dame Wilhelmina Featherst', honour: { title: 'Dame', turn: 3 } })).toContain('_titled_')
  expect(chip({ name: 'Dame Abcdefghijklmnopqrst', honour: { title: 'Dame', turn: 3 } })).toContain('_unbroken_')
  const honoured = player({ honour: { title: 'Sir', turn: 3 } })
  expect(renderToStaticMarkup(<PlayerRow player={honoured} state={state([honoured])} myId="me" />)).toContain('Honoured by the Palace')
})

it('says what it takes from the figures of the game', () => {
  const at = (honourFrom?: number, patch: Partial<Player> = {}) => {
    const { worth } = race()
    return renderToStaticMarkup(<PalaceRule state={state([me], { race: race({ worth: { ...worth, honourFrom } }) })} me={{ ...me, ...patch }} />)
  }
  expect(at(80)).toContain('a reputation of 80 or more')
  expect(at(60, { honour: { turn: 2 } })).toContain('You have been honoured')
  expect(at()).toBe('') // from an older server
})

it('tells of it on the podium in the words that were chosen', () => {
  expect(momentWords({ kind: 'honour', round: 3, what: 'dame' })).toBe('Was made a Dame by the Palace')
  expect(momentWords({ kind: 'honour', round: 3, what: 'sir' })).toBe('Was made a Sir by the Palace')
  expect(momentWords({ kind: 'honour', round: 3 })).toBe('Was honoured by the Palace')
})

it('is heard once, by everybody, and further away for the others', () => {
  const [before, after] = [state([me]), state([{ ...me, honour: { title: 'Sir', turn: 1 } }])]
  const heard = (from: typeof before, to: typeof after, myId = 'me') => honourCues({ before: from, after: to, myId, motionOf: () => 'drive', calm: false }, 0)
  expect(heard(before, after)).toHaveLength(2)
  expect(heard(after, after)).toHaveLength(0)
  expect(heard(after, before)).toHaveLength(0)
  expect(heard(before, after, 'bea')[0].gain).toBe(0.5)
})
