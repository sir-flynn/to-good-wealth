import { type ReactNode, useEffect } from 'react'
import { flushSync } from 'react-dom'
import { choosingExample, tooFewExample } from '../../../src/net/choosing.example'
import type { Choosing, GameState, Mine, Opened, Player, Result, Score } from '../../../src/net/protocol'
import { IconButton } from '../../../src/ui/common/IconButton'
import { EncoreBar } from '../../../src/ui/closing/EncoreBar'
import { landmarks, quarters } from '../../../src/ui/logic/testEmpire'
import { score } from '../../../src/ui/logic/testState'
import { Finale } from '../../../src/ui/over/Finale'
import { Results } from '../../../src/ui/over/Results'
import { RaceDialog } from '../../../src/ui/race/RaceDialog'
import type { Drawn } from '../moment'
import { goodLife } from '../people'

const nothing = () => {}
/** A stand-in for the tools at the top right, as the settings bring the world with them. */
const corner = (wide: boolean) => (
  <>
    {wide && <><IconButton icon="kind:tax" label="Everything so far" onClick={nothing} /><IconButton icon="help" label="How to play" onClick={nothing} /><IconButton icon="play" label="Mute all sound" onClick={nothing} /></>}
    <IconButton icon="players" label="Settings" onClick={nothing} />
  </>
)

const begun = goodLife()
const estate = { ...begun.dreams[0], location: 'The Cotswolds, England', blurb: 'Honey stone stables, a proper arena and a horse who has opinions about the time you call breakfast.' }
const scored = (id: string, name: string, [freedom, dream, kept, quarters, reputation]: number[], patch: Partial<Score> = {}): Score =>
  score(id, name, { freedom, dream, kept, quarters, reputation, total: freedom + dream + kept + quarters + reputation, ...patch })
const SCORES = [scored('me', 'Maximilian', [10, 20, 35, 20, 10]), scored('rafe', 'Rafe', [10, 20, 35, 10, 15]), scored('clem', 'Clementine', [10, 20, 15, 10, 5]), scored('otti', 'Ottilie', [10, 0, 15, 0, 10]), scored('bart', 'Bartholomew', [0, 0, 0, 0, 15]), scored('marl', 'Marlowe', [0, 0, 0, 0, 10])]
const YEARS = ['The stables have a waiting list, and the horse runs it.', 'There is a cafe at the gate that serves only toast.', 'Every rosette is still on the wall of the downstairs bathroom.']
const OPENED: Opened[] = [
  { id: 1, wasId: 'rafe', runnerId: 'rafe', strengths: [{ playerId: 'rafe', pays: 650_000 }, { playerId: 'me', pays: 124_000, money: 124_000 }], order: ['rafe', 'me', 'clem', 'otti', 'bart', 'marl'] },
  { id: 2, wasId: 'clem', runnerId: 'me', strengths: [{ playerId: 'me', pays: 544_000, money: 124_000 }, { playerId: 'clem', pays: 540_000 }], order: ['rafe', 'me', 'clem', 'otti', 'bart', 'marl'] },
  { id: 3, wasId: 'me', runnerId: 'me', strengths: [{ playerId: 'me', pays: 794_000 }], order: ['me', 'rafe', 'clem', 'otti', 'bart', 'marl'] },
  { id: 4, wasId: 'otti', runnerId: 'clem', strengths: [{ playerId: 'clem', pays: 90_000, money: 90_000 }, { playerId: 'otti', pays: 48_000 }], order: ['me', 'rafe', 'clem', 'otti', 'bart', 'marl'] },
]
const SECRET = { kind: 'news' as const, playerId: 'rafe', about: 'The backups', text: 'A cleaner found the slide that said so, and read it out on the radio.', change: -12, points: -5, order: ['me', 'rafe', 'clem', 'otti', 'bart', 'marl'] }

const RESULT: Result = {
  winnerIds: ['me'], scores: SCORES, decided: 'quarters', loose: [], quarters: OPENED,
  places: SCORES.map(({ playerId }, i) => ({
    playerId, place: i + 1, by: i < 4 ? 'kept' as const : 'reputation' as const,
    moments: i === 0 ? [{ kind: 'out' as const, round: 24 }, { kind: 'dream' as const, round: 52, what: 'The equestrian estate' }, { kind: 'payday' as const, round: 58, amount: 1_900_000 }] : i < 4 ? [{ kind: 'out' as const, round: 20 + i }, { kind: 'flag' as const, round: 55 }] : [],
  })),
  epilogues: SCORES.map(({ playerId, name }) => ({ playerId, name, lines: YEARS })),
}

const over = (result: Partial<Result> = {}, more: Partial<GameState> = {}): GameState => ({
  ...begun, phase: 'over', hostId: 'me', winnerId: 'me', winner: { name: 'Maximilian', dreamId: 'equestrian-estate', stamps: [], points: 95, bought: true }, dreams: [estate], scores: SCORES,
  closing: { left: 0, firstId: 'rafe' } as GameState['closing'], quarters: quarters(), landmarks: landmarks(), result: { ...RESULT, ...result }, ...more,
})

const LONGEST = ['Maximilian-Alexander', 'Wilhelmina of Wapping'.slice(0, 20), 'Bartholomew the Bold'].map((name) => name.slice(0, 20))
function renamed(state: GameState): GameState {
  const names = new Map(state.players.map(({ id }, i) => [id, LONGEST[i % 3]]))
  const called = <Each extends { playerId: string; name: string }>(all: Each[]) => all.map((each) => ({ ...each, name: names.get(each.playerId) ?? each.name }))
  const result = state.result!
  return { ...state, players: state.players.map((player): Player => ({ ...player, name: names.get(player.id)! })), winner: { ...state.winner!, name: names.get(state.winnerId)! }, scores: called(state.scores!), result: { ...result, scores: called(result.scores), epilogues: called(result.epilogues) } }
}

const Room = ({ children }: { children: ReactNode }) => <div style={{ position: 'fixed', inset: 0, pointerEvents: 'none' }}>{children}</div>
const press = (pressed: string | RegExp) => [...document.querySelectorAll<HTMLElement>('button, summary')].find((one) => (typeof pressed === 'string' ? one.innerText.trim() === pressed : pressed.test(one.innerText)))?.click()

/** Presses what it is given, one after another, as soon as it is there. */
function Pressing({ children, these }: { children: ReactNode; these: (string | RegExp)[] }) {
  useEffect(() => {
    let gone = false
    queueMicrotask(() => { if (!gone) for (const each of these) flushSync(() => press(each)) })
    return () => { gone = true }
  }, [these])
  return <Room>{children}</Room>
}

const results = (name: string, state: GameState, { chose, these = [] }: { chose?: Choosing; these?: (string | RegExp)[] } = {}): Drawn =>
  ({ name: `end ${name}`, state, mine: { chose } as Mine, show: () => <Pressing these={these}><Results state={state} myId="me" open={nothing} corner={corner} /></Pressing> })

const whole = over({ loose: [{ kind: 'suit', playerId: 'clem', text: 'Clementine against Rafe, over the noise of the vending machines. The judge had used one, and found for Clementine: £240,000.' }, SECRET], epilogues: [...RESULT.epilogues, { playerId: 'gone', name: 'Wilhelmina', lines: ['Left the table in round 31, and is said to be very happy in Wales.'], left: true }], watching: ['me', 'rafe'] })
const PAGES = ['day', 'suit', 'count', 'quarters', 'secret', 'left', 'sixth', 'fifth', 'fourth', 'third', 'second', 'first']
const page = (kind: string, state = whole, name = kind): Drawn =>
  ({ name: `end page ${name}`, state, show: () => <Pressing these={Array(PAGES.indexOf(kind)).fill('Next')}><Finale state={state} myId="me" onDone={nothing} corner={corner} /></Pressing> })

const two = (patch: Partial<Result> = {}, more: Partial<GameState> = {}) => over({ scores: SCORES.slice(0, 2), places: RESULT.places!.slice(0, 2), epilogues: RESULT.epilogues.slice(0, 2), ...patch }, { players: begun.players.slice(0, 2), scores: SCORES.slice(0, 2), ...more })
const level = over({ decided: 'shared', winnerIds: ['me', 'rafe'], places: RESULT.places!.map((place, i) => ({ ...place, place: [1, 1, 3, 3, 5, 6][i] })) })
const guest = { hostId: 'rafe' }
const asked = { carryOn: { byId: 'rafe', yes: ['rafe', 'otti'], waiting: ['me', 'clem'] } }
const playedOn: GameState = { ...begun, encore: { rounds: 10, postcard: 'A postcard from the Cotswolds: the horse has been made a partner in the firm, and has opinions about the font.' } as GameState['encore'], result: RESULT }

/** Everything from the last turn to the way out, and a little of what comes after. */
export const moments: Drawn[] = [
  results('results', over(), { chose: choosingExample }),
  results('results for two', two()),
  results('results for a guest', over({}, guest), { chose: tooFewExample }),
  results('results shared', level),
  results('results longest', renamed(over({ loose: [SECRET], ...asked }, { ...guest, legacy: { ...({} as NonNullable<GameState['legacy']>), name: 'The Plain Bill', by: 'Clementine', byId: 'clem', saved: 123_456 } })), { chose: choosingExample }),
  results('results still watched', over({ watching: ['rafe', 'clem', 'otti'] })),
  results('results asked to carry on', over(asked)),
  results('results carrying on', over({ carryOn: { byId: 'me', yes: ['me'], waiting: ['rafe', 'clem'] } })),
  results('results without the winner', over({}, { players: begun.players.slice(0, 5), winnerId: 'otti', winner: { name: 'Ottilie', dreamId: 'equestrian-estate', stamps: [], points: 35, bought: true } })),
  results('results without a word', over({ places: undefined, quarters: undefined, scores: [], epilogues: [] }, { scores: [], winner: null, winnerId: '' })),
  results('the whole story', over(), { these: [/^1\s/, /^2\s/, 'The whole story'] }),
  results('how well you chose', over({ shown: [{ playerId: 'me', score: 74 }, { playerId: 'clem', score: 81 }] }), { chose: choosingExample, these: [/two questions/] }),
  results('two questions', over(), { these: [/two questions/i] }),
  ...PAGES.map((kind) => page(kind)),
  page('count', renamed(whole), 'count longest'),
  page('quarters', renamed(whole), 'quarters longest'),
  page('first', renamed(whole), 'first longest'),
  {
    name: 'end encore', state: playedOn,
    show: () => <Room><div data-on="dusk" style={{ position: 'absolute', right: 16, bottom: 16, width: 'min(400px, 100% - 32px)', background: 'var(--dusk)', padding: 16, pointerEvents: 'auto' }}><EncoreBar state={playedOn} me={playedOn.players[0]} act={nothing} busy={false} /></div></Room>,
  },
  { name: 'end seen again', state: playedOn, show: () => <RaceDialog state={playedOn} me={playedOn.players[0]} onClose={nothing} /> },
]
