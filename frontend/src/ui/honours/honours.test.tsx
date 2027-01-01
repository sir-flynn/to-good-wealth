import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { honourCues } from '../../audio/director/honours'
import { LASTS_S, TOUCHES } from '../../scene/honours/plan'
import { momentWords } from '../logic/moments'
import { player, race, state } from '../logic/testState'
import { PlayerRow } from '../players/PlayerRow'
import { OfferLetter } from './OfferLetter'
import { TheMove } from '../turn/testMove'
import { publicPlayer } from '../table/public'
import { Seats } from '../table/Seats'
import { HonourRule } from './HonourRule'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const idle = { act: () => {}, busy: false }
const letter = { title: 'Not a bill, for once', body: 'Would you be content?', answers: ['Accept, as Sir', 'Accept, as Dame', 'Accept, and use no title', 'Decline'] }
const me = player({ ring: 'outer' })

/** Renders with what only this player has been told. A page rendered to a string sees only what a store began with. */
function told(mine: Mine | null, render: () => string) {
  const begun = useGame.getInitialState()
  begun.mine = mine
  try { return render() } finally { begun.mine = null }
}
const news = (honours: Mine['honours']) => told({ honours }, () => renderToStaticMarkup(<TheMove state={state([me], { phase: 'roll' })} me={me} />))

it('has the letter wait on the turn, then what came of it, and otherwise at most a hint', () => {
  expect(news({ letter })).toMatch(/A letter that only you can see.*Not a bill, for once/)
  expect(news({ letter })).not.toContain('content?') // until it is opened
  expect(news({ reply: 'You wrote back, kindly.' })).toContain('You wrote back, kindly.')
  expect(news({ near: 'People are saying good things.' })).toContain('good things')
  expect(news(undefined)).not.toMatch(/A letter that only you can see|You wrote back|good things/)
})

it('gives every answer the same look, and none of them is guessed', () => {
  const page = renderToStaticMarkup(<OfferLetter letter={letter} to="Sir Toby" {...idle} />)
  for (const answer of letter.answers) expect(page).toContain(answer)
  expect(new Set([...page.matchAll(/<button[^>]*>/g)].map(([tag]) => tag)).size).toBe(1)
  expect(page).not.toContain('button-primary')
  expect(page).toMatch(/Cabinet Office.*In confidence.*To Sir Toby/)
  expect(page).not.toMatch(/<svg|<img|Palace/)
})

it('keeps a medal beside somebody honoured, with a title or without, and shows a long name whole', () => {
  const seat = (patch: Partial<Player>) => renderToStaticMarkup(<Seats state={state([player(patch)])} me={player(patch)} slips={[]} onOpen={() => {}} />)
  expect(seat({})).not.toContain('on the honours list')
  expect(seat({ honour: { turn: 3 } })).toMatch(/on the honours list.*_medal_/)
  expect(seat({ honour: { turn: 3 } })).not.toMatch(/_long_|_packed_/)
  expect(seat({ name: 'Dame Montgomery Fitzwarre', honour: { title: 'Dame', turn: 3 } })).toMatch(/_long_[^"]*_packed_[^>]*><bdi>Dame Montgomery Fitzwarre</)
  expect(seat({ name: 'Sir Mo Winterbotham', honour: { title: 'Sir', turn: 3 } })).toMatch(/_long_/)
  expect(seat({ name: 'Sir Mo Winterbotham', honour: { title: 'Sir', turn: 3 } })).not.toContain('_packed_')
  const honoured = player({ honour: { title: 'Sir', turn: 3 } })
  expect(renderToStaticMarkup(<PlayerRow them={publicPlayer(honoured)} state={state([honoured])} me open={false} onToggle={() => {}} />)).toContain('On the honours list')
})

it('says what it takes from the figures of the game', () => {
  const at = (honourFrom?: number, patch: Partial<Player> = {}) => {
    const { worth } = race()
    return renderToStaticMarkup(<HonourRule state={state([me], { race: race({ worth: { ...worth, honourFrom } }) })} me={{ ...me, ...patch }} />)
  }
  expect(at(80)).toContain('a reputation of 80 or more')
  expect(at(60, { honour: { turn: 2 } })).toContain('You have been honoured')
  expect(at()).toBe('') // from an older server
})

it('tells of it on the podium in the words that were chosen', () => {
  expect(momentWords({ kind: 'honour', round: 3, what: 'dame' })).toBe('Was made a Dame')
  expect(momentWords({ kind: 'honour', round: 3, what: 'sir' })).toBe('Was made a Sir')
  expect(momentWords({ kind: 'honour', round: 3 })).toBe('Was given a knighthood')
})

it('is heard once, by everybody, and further away for the others', () => {
  const [before, after] = [state([me]), state([{ ...me, honour: { title: 'Sir', turn: 1 } }])]
  const heard = (from: typeof before, to: typeof after, myId = 'me', calm = false) => honourCues({ before: from, after: to, myId, motionOf: () => 'drive', calm }, 0)
  const ids = (...told: Parameters<typeof heard>) => heard(...told).map(({ id }) => id)
  expect(ids(before, after)).toEqual(['sting-honour', 'honour-draw', 'honour-touch', 'honour-touch', 'honour-applause'])
  expect(heard(before, after).filter(({ id }) => id === 'honour-touch').map(({ at }) => at / 1000)).toEqual(TOUCHES) // with the sword on the board
  expect(heard(before, after).at(-1)).toMatchObject({ id: 'honour-applause', at: LASTS_S * 1000 }) // any sooner, and it is over before the music
  expect(ids(before, after, 'me', true)).toEqual(['sting-honour', 'honour-applause'])
  expect(ids(after, after)).toEqual([])
  expect(heard(before, after, 'bea')[0].gain).toBe(0.5)
  expect(ids(after, before)).toEqual(['sting-honour-lost'])
  expect(ids(after, { ...before, phase: 'over' })).toEqual([]) // the results tell of it first
})
