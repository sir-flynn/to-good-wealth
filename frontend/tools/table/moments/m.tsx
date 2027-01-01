import { useEffect, useState } from 'react'
import type { Card, GameState, Mine, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { useSettings } from '../../../src/settings/store'
import { CallTime } from '../../../src/ui/closing/CallTime'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { casino } from '../../../src/ui/logic/testLife'
import { card, stamps } from '../../../src/ui/logic/testState'
import { Answers } from '../../../src/ui/table/Answers'
import { Emblem } from '../../../src/ui/table/emblems/Emblem'
import { Figures } from '../../../src/ui/table/Figures'
import { type FormProps, FORMS } from '../../../src/ui/table/forms'
import { PaperCard } from '../../../src/ui/table/PaperCard'
import { WatchCard } from '../../../src/ui/turn/WatchCard'
import type { Drawn } from '../moment'
import { cafe, evening, goodLife } from '../people'

interface Scene { /** With the cards as the game has them now. */ old?: boolean; status?: 'open' | 'reconnecting'; error?: string; warning?: string; press?: string; /** What happens once it is there. */ then?: Partial<GameState> }

/** The cards of others as the game will deal them once stages/card.tsx asks for a `WatchCard`, and a deal of one's own as it will be on paper. */
function Dealt(props: FormProps) {
  const { card: { title, body }, state, me } = props
  if (state.turnId !== me.id && !state.waiting.includes(me.id)) return <WatchCard card={props.card} state={state} />
  return (
    <PaperCard
      form="deal" title={title} emblem={<Emblem name="toast" />} words={body}
      figures={<Figures first={{ value: '£22,000', what: 'to pay now' }} second={{ value: '-£250', what: 'every month' }} />}
      answers={<Answers busy={false} answers={[{ label: 'Make an offer', onPress: () => {} }, { label: 'Leave it', onPress: () => {} }]} />}
    />
  )
}

const OLD = { ...FORMS }
const deal = () => { for (const form of Object.keys(FORMS) as (keyof typeof FORMS)[]) FORMS[form] = Dealt }

function InGame({ old = false, status = 'open', error, warning, press, then }: Scene) {
  useState(() => {
    setTips(true)
    useGame.setState({ status, letters: null, send: () => {} }) // there is no server to refuse anything
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
    useGuide.setState({ open: false, at: null, asked: false })
    if (!old) deal()
  })
  useEffect(() => {
    if (press) [...document.querySelectorAll<HTMLElement>('button')].find((button) => (button.ariaLabel ?? button.innerText).startsWith(press))?.click()
  }, [press])
  useEffect(() => {
    const frame = requestAnimationFrame(() => useGame.setState({ error: error ?? null, warning: warning ?? null })) // once what is pressed lies open
    if (!old) deal() // once more, as the moment before puts them back after this one is drawn
    return () => {
      cancelAnimationFrame(frame)
      Object.assign(FORMS, OLD)
      useGame.setState({ error: null, warning: null })
    }
  }, [old, error, warning])
  useEffect(() => {
    if (!then) return
    const was = useSettings.getState().reducedMotion
    useSettings.setState({ reducedMotion: false }) // or nothing would ever be on its way
    const frame = requestAnimationFrame(() => useGame.setState(({ state }) => ({ state: state && { ...state, ...then } })))
    return () => {
      cancelAnimationFrame(frame)
      useSettings.setState({ reducedMotion: was })
    }
  }, [then])
  return <Hud />
}

const moment = (name: string, state: GameState, { mine, ...scene }: Scene & { mine?: Mine } = {}, more: Partial<Drawn> = {}): Drawn => ({ name: `m ${name}`, state, mine, show: () => <InGame {...scene} />, ...more })

const LONGEST = 'Maximilian-Alexander'
const long = (state: GameState): GameState => ({ ...state, players: state.players.map((player, i) => ({ ...player, name: i % 2 ? 'Dame Wilhelmina-Jane' : LONGEST, ...(i % 2 && { honour: 'dame' as never }) })) })
const theirs = (phase: GameState['phase'], patch: Partial<GameState> = {}) => goodLife({}, { turnId: 'rafe', waiting: ['rafe'], phase, ...patch })
const them = (state: GameState, patch: Partial<Player>): GameState => ({ ...state, players: state.players.map((player) => (player.id === 'rafe' ? { ...player, ...patch } : player)) })
const looksOn = (shown: Partial<Card>, patch: Partial<GameState> = {}) => theirs('card', { card: card({ id: 'theirs', ...shown }), ...patch })
const soon = (seconds: number) => Date.now() + seconds * 1000
const rollOf = (playerId: string) => ({ seq: 9, playerId, dice: [4, 3], ring: 'outer' as const, from: 11, to: 18 })
const hotel = { id: 'h', name: 'The Harbour Hotel', category: 'hotel' as const } as unknown as Card['place']
const asks = (agreed: string[], on = false) => ({ byId: 'rafe', agreed, on, until: soon(on ? 1781 : 60) })
const offer = { ...cafe, id: 'cafe' }

/** Today's card of dusk is too full for a question above it on a phone on its side. On paper it fits. */
const TALL = ['1366x768', '390x664', '390x844', '1366x650', '1280x720', '1024x768', '960x560', '1920x1080', '360x740', '768x1024', '320x640']

/** Somebody else's turn, time running out, a pause, a vote and trouble. */
export const moments: Drawn[] = [
  moment('others', looksOn({ kind: 'visit', title: 'A hotel', place: hotel, cost: 9000 }), {}, { drawing: { '1366x768': 'B-Others' }, apart: { plate: 'it has no slip in this moment', book: 'the same', shares: 'its slip is another' } }),
  moment('others about to roll', theirs('roll')),
  moment('others choosing', them(theirs('choose'), { boostTurns: 1 })),
  moment('others have bought', looksOn({ ...cafe, taken: true })),
  moment('others haggle', looksOn({ ...cafe, haggle: { asked: 120_000, offered: 108_000, answer: 'firm', reply: '' } })),
  moment('others longest', long(looksOn({ kind: 'problem', title: 'Something with your name on it has gone wrong', publicity: { answers: ['Pay every supplier today, by hand', 'Call it routine'], problem: { group: 'guests', name: 'Guests', size: 2, why: 'you own 2 hotels, a castle and the last ferry to the islands' }, outcome: { chosen: 0, change: -3, reputation: 55, text: '', notes: [], lesson: '' } } }, { deadline: soon(14) }))),
  moment('others at the casino', looksOn({ kind: 'casino', title: 'The wheel', casino: casino({ last: { kind: 'even', on: 1, stake: 20_000, ball: 7, won: 40_000 } }) })),
  moment('others rolling', theirs('roll', { lastRoll: rollOf('rafe') }), { then: { lastRoll: { ...rollOf('rafe'), seq: 10 } } }),
  moment('others lost', them(theirs('card', { card: offer, deadline: soon(95) }), { connected: false })),
  moment('others quiet', them(theirs('card', { card: offer }), { still: true })),
  moment('two others', theirs('card', { card: offer, waiting: ['rafe', 'clem'] })),
  moment('last seconds', evening({}, { phase: 'card', card: offer, deadline: soon(14) }), {}, { drawing: { '844x390': 'B-PhoneSide' } }),
  moment('last seconds of a roll', goodLife({}, { deadline: soon(14) })),
  moment('asked to pause', goodLife({}, { pause: asks(['rafe']) })),
  moment('asked to pause with a card', long(evening({}, { phase: 'card', card: offer, pause: asks(['rafe']) })), { old: true }, { at: TALL }),
  moment('waiting for a pause', theirs('roll', { pause: { ...asks(['rafe', 'me']) } })),
  moment('paused', goodLife({}, { pause: asks(['rafe', 'me'], true) })),
  moment('a vote', theirs('roll', { call: { byId: 'rafe', yes: ['rafe'], waiting: ['me', 'clem'] } })),
  moment('a vote with a card', evening({}, { phase: 'card', card: offer, call: { byId: 'rafe', yes: ['rafe'], waiting: ['me', 'clem'] } }), { old: true }, { at: TALL }),
  moment('went quiet', goodLife({ still: true })),
  moment('line lost', goodLife(), { status: 'reconnecting' }),
  moment('line lost with a card', evening({}, { phase: 'card', card: offer }), { status: 'reconnecting' }),
  moment('line lost over the book', goodLife(), { status: 'reconnecting', press: 'Bank book' }),
  moment('refused', goodLife(), { error: 'You cannot afford that.' }),
  moment('refused over the book', goodLife(), { error: 'You cannot afford that.', press: 'Bank book' }),
  moment('closing down', goodLife(), { warning: 'The server stops in ten minutes, and your game comes back after it.' }),
  moment('needed', theirs('roll'), { press: 'Passport', then: { turnId: 'me', waiting: ['me'] } }),
  moment('asked over the book', goodLife(), { press: 'Bank book', then: { pause: asks(['rafe']) } }),
  { name: 'm finish early', state: goodLife(), show: () => <Asking /> },
  moment('nothing at all', evening({ holdings: [], cash: 0 }, { turnId: 'gone', waiting: [], phase: 'roll', companies: [] })),
  moment('dream of others', looksOn({ kind: 'dream', title: 'Equestrian estate', taken: true }), {}),
  moment('many stamps', theirs('roll', { players: goodLife({ stamps: stamps(11) }).players })),
]

/** The question before it is put to the table. */
function Asking() {
  const state = goodLife()
  useEffect(() => document.querySelector<HTMLElement>('[data-ask] button')?.click(), [])
  return <div data-ask><CallTime state={state} me={state.players[0]} act={() => {}} busy={false} /></div>
}
