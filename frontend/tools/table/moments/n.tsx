import { type ComponentProps, useEffect, useState } from 'react'
import type { GameState, Row, World } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { useAway } from '../../../src/scene/world/away'
import { Panels } from '../../../src/scene/world/WorldPanels'
import { setTips, useTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { RowDialog } from '../../../src/ui/rows/RowDialog'
import { WorldDialog } from '../../../src/ui/world/WorldDialog'
import type { Drawn } from '../moment'
import { cafe, evening, goodLife } from '../people'

type Guide = Partial<ReturnType<typeof useGuide.getState>>
type Said = Partial<ComponentProps<typeof Panels>>
interface Scene { guide?: Guide; picture?: 'drawn' | 'failed'; wide?: boolean; viewing?: boolean; world?: Said; lost?: boolean; tips?: boolean }

const NO_GUIDE: Guide = { open: false, at: null, asked: false, hint: false, missed: null, refused: null, toCome: false, wish: null, failed: null }
const NOTHING: ComponentProps<typeof Panels> = { destinations: [], choosing: false, getting: null, ready: null, place: null, stage: null, problem: null, still: null, globe: [], playing: true, way: 'fly', door: false, needed: null, offer: null }

/** The whole game, with what the board and the world have to say. */
function Board({ guide = {}, picture = 'drawn', wide = false, viewing = false, world, lost = false, tips = false }: Scene) {
  const begin = () => {
    setTips(true)
    if (!tips) useTips.setState({ off: true })
    useGame.setState({ status: lost ? 'reconnecting' : 'open', letters: null })
    useBoard.setState({ wide, looking: viewing, picture, viewing: viewing ? { dreamId: 'equestrian-estate', plot: 0 } : null })
    useGuide.setState({ ...NO_GUIDE, ...guide })
    useAway.setState({ destinations: world?.destinations ?? [] })
  }
  useState(begin)
  useEffect(() => { begin(); return () => {
    useBoard.setState({ picture: 'loading', viewing: null, looking: false })
    useGuide.setState(NO_GUIDE)
    useAway.setState({ destinations: [] })
  } }, [])
  return <>{!world?.place && <Hud />}{world && <Panels {...NOTHING} {...world} />}</>
}

const moment = (name: string, state: GameState, scene: Scene = {}): Drawn => ({ name: `n ${name}`, state, show: () => <Board {...scene} /> })

const LONGEST = 'Maximilian-Alexander'
const named = (state: GameState): GameState => ({ ...state, players: state.players.map((player) => (player.id === 'rafe' ? { ...player, name: LONGEST } : player)) })
const theirs = goodLife({}, { turnId: 'rafe', waiting: ['rafe'] })
const deal = evening({}, { phase: 'card', card: { ...cafe, id: 'cafe' } })

const sea: World = { id: 'sea', title: 'The Narrow Sea', body: 'The Narrow Sea is shut. Everything that comes by ship costs more, and the ships are all on the other side of it, looking at the view.', phase: 'on', left: 2, dreamOff: 15, lines: [
  { playerId: 'me', cost: 420, why: 'the Narrow Sea is shut to everybody', ready: 'you once fixed your rate' }, { playerId: 'rafe', cost: 84_000, why: 'you own three hotels', ready: undefined },
] } as World
const jars: Row = { id: 'row-1', story: 'breakfast', here: 'Quorrow', other: 'Perrimund', phase: 'papers', title: 'Breakfast for two countries', body: 'The makers of marmalade have marched on the harbour at Quorrow with spoons. A minister has promised to look into the jars.', left: 2, lines: [{ playerId: 'rafe', cost: 0, answer: 'Find other buyers now' }, { playerId: 'me', cost: 0 }] } as unknown as Row
const over = { ...jars, phase: 'over', came: true, lines: [{ playerId: 'rafe', cost: 400_000, answer: 'Find other buyers now', text: 'The other buyers wanted jam.' }] } as unknown as Row

const inn = { id: 'the-gleneagles-hotel', name: 'Gleneagles', where: 'Perthshire, Scotland', told: 'Modelled from maps and photographs. Not connected with or approved by the hotel.', credits: [{ title: 'Land', licence: 'OGL v3', terms: 'https://licence.example', address: 'https://source.example', wording: 'Contains public land data' }], extracts: [] }
const places = [inn, { ...inn, id: 'equestrian-estate', name: 'Equestrian estate', where: 'The Cotswolds, England' }, { ...inn, id: 'third', name: 'The Grand Hotel Something-on-the-Water', where: 'Somewhere a good way off' }] as unknown as Said['destinations']
const there: Said = { destinations: places, door: true }
const offer = { id: inn.id, name: inn.name, dream: false, again: false }
const still = { id: inn.id, name: inn.name, where: inn.where, told: 'The hotel is modelled from photographs, maps and surveys. The land round it in this picture is invented.', address: '/dreams/equestrian-estate.webp' }

/** The board's side: towns, the bay, the newspaper, the world, and the board when there is no picture of it. */
export const moments: Drawn[] = [
  moment('towns at rest', goodLife(), { guide: { open: true } }),
  moment('your town', goodLife(), { guide: { open: true, at: 'me', asked: true } }),
  moment('a town of somebody with a long name', named(theirs), { guide: { open: true, at: 'rafe', asked: true } }),
  moment('taken to a town', theirs, { guide: { open: true, at: 'rafe' } }),
  moment('town hint', goodLife(), { guide: { open: true, hint: true } }),
  moment('town refused', deal, { guide: { open: true, refused: 'Answer your card first.' } }),
  moment('towns not fetched', goodLife(), { guide: { toCome: true, failed: { playerId: 'me', block: null } } }),
  // on an upright phone the notice of the lost line lies over it, until that stands on the edge of the table
  { ...moment('towns while the line is lost', goodLife(), { guide: { open: true }, lost: true }), at: ['1366x768', '1366x650', '1280x720', '1024x768', '960x560', '1920x1080', '844x390', '667x375'] },
  moment('something to see in a town', theirs, { guide: { open: true, missed: { playerId: 'me', block: 1 } } }),
  moment('bay with a world beyond', goodLife(), { wide: true, guide: { open: true }, world: there }),
  moment('dream looked at', goodLife(), { viewing: true, world: there }),
  moment('headlines', goodLife({}, { world: sea, row: jars })),
  moment('headlines of a long kind', named(goodLife({}, { turnId: 'rafe', waiting: ['rafe'], world: { ...sea, phase: 'coming', title: 'Nobody can pay for anything' } as World, row: jars }))),
  moment('first hint', evening({}, { turnNo: 1 }), { tips: true }),
  moment('offer', goodLife(), { guide: { open: true }, world: { ...there, offer } }),
  moment('offer beside a card', deal, { world: { ...there, offer } }),
  moment('getting ready', goodLife(), { world: { ...there, getting: places![2] } }),
  moment('getting ready beside a card', deal, { world: { ...there, getting: places![2] } }),
  moment('not reached', theirs, { world: { ...there, problem: 'Gleneagles could not be reached just now. Try again later.' } }),
  moment('flying out', theirs, { world: { ...there, place: places![2], stage: 'out' } }),
  moment('there on your turn', goodLife(), { world: { ...there, place: places![2], stage: 'there' } }),
  moment('flying home', theirs, { world: { ...there, place: inn as never, stage: 'home' } }),
  moment('postcard', goodLife(), { world: { ...there, way: 'still', still } }),
  moment('postcard beside a card', deal, { world: { ...there, way: 'still', still } }),
  moment('look round the world', goodLife(), { world: { ...there, choosing: true, globe: inn.credits as never } }),
  moment('look round slowly', goodLife(), { world: { ...there, destinations: [], choosing: true, way: 'ask' } }),
  moment('no picture', goodLife(), { picture: 'failed' }),
  moment('no picture beside a card', deal, { picture: 'failed' }),
  moment('no picture on the turn of another', theirs, { picture: 'failed' }),
  { name: 'n paper of the world', state: goodLife({}, { world: sea }), show: () => <Sheet of="world" state={goodLife({}, { world: sea })} /> },
  { name: 'n paper of a contract', state: goodLife({}, { row: jars }), show: () => <Sheet of="row" state={goodLife({}, { row: jars })} /> },
  { name: 'n paper of a contract that is over', state: goodLife({}, { row: over }), show: () => <Sheet of="row" state={goodLife({}, { row: over })} /> },
]

function Sheet({ of, state }: { of: 'world' | 'row'; state: GameState }) {
  const me = state.players.find(({ id }) => id === 'me')!
  return <><Board />{of === 'world' ? <WorldDialog state={state} me={me} onClose={() => {}} /> : <RowDialog state={state} onClose={() => {}} />}</>
}
