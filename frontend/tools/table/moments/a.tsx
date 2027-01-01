import { useEffect, useState } from 'react'
import type { GameState, Mine, Player } from '../../../src/net/protocol'
import { useGame } from '../../../src/net/store'
import { useBoard } from '../../../src/scene/store'
import { useGuide } from '../../../src/scene/town/guide'
import { setTips } from '../../../src/ui/guide/tips'
import { Hud } from '../../../src/ui/Hud'
import { card, stamps } from '../../../src/ui/logic/testState'
import { casino, suit } from '../../../src/ui/logic/testLife'
import { Answers } from '../../../src/ui/table/Answers'
import { Emblem } from '../../../src/ui/table/emblems/Emblem'
import { Figures } from '../../../src/ui/table/Figures'
import { FORMS } from '../../../src/ui/table/forms'
import { PaperCard } from '../../../src/ui/table/PaperCard'
import type { Drawn } from '../moment'
import { cafe, evening, goodLife } from '../people'

/** What the page knows besides the state, for one look. */
interface Scene { wide?: boolean; town?: string | null; status?: 'open' | 'reconnecting' }

/** The whole game as it is drawn over the board, asked for as a player asks for it. */
function InGame({ wide = false, town = null, status = 'open' }: Scene) {
  useState(() => {
    setTips(true)
    useGame.setState({ status, letters: null })
    useBoard.setState({ wide, looking: false, picture: 'drawn' })
    useGuide.setState({ open: town !== null, at: town, asked: town !== null })
  })
  return <Hud />
}

const moment = (name: string, state: GameState, { mine, ...scene }: Scene & { mine?: Mine } = {}, more: Partial<Drawn> = {}): Drawn => ({ name: `a ${name}`, state, mine, show: () => <InGame {...scene} />, ...more })

const LONGEST = 'Maximilian-Alexander'
const long = (state: GameState): GameState => ({ ...state, players: state.players.map((player, i) => ({ ...player, name: i % 2 ? 'Dame Wilhelmina-Jane' : LONGEST, ...(i % 2 && { honour: 'dame' as never }) })) })
const theirs = (phase: GameState['phase'], patch: Partial<GameState> = {}) => goodLife({}, { turnId: 'rafe', waiting: ['rafe'], phase, ...patch })
const offer = { ...cafe, id: 'cafe' }
const asked = card({
  id: 'press', kind: 'publicity', title: 'Nobody can check in', publicity: { answers: ['Pay every supplier today, by hand', 'Pay the smallest firms first', 'Call it routine, and carry on'] },
  body: 'Thieves have locked the computers at your hotels and would like paying. Two hundred small firms supply you, and none of them can send a bill. You were told about the backups last year, on a slide.',
})
const ministry = { untaxed: 1380, free: 1000, rate: 40, toCome: 152, pot: 60, saving: true, dueIn: 3 }
/** All that stood beside the money. */
const beside: Partial<Player> = {
  cash: 9_400, finances: { passive: 230, income: 5630, expenses: 6173, cashflow: -543 }, cashMoves: [{ change: -4200, why: 'The boiler' }], ministry,
  car: { ticking: true } as Player['car'], vat: { turnover: 70_000, line: 90_000, trades: [] }, contract: { rowId: 'r', title: 'Breakfast for two countries', each: 4000, base: 90_000, had: 8000 }, rowBill: { title: 'Quiet locks', dues: [500, 400] },
  hobby: { id: 'bees', name: 'Beekeeping', monthly: 90, spent: 270, paydays: 3, gives: 'honey' },
}
const hidden = { things: ['A loft'], tax: 4000, interest: 200, penalty: 800, total: 5000, later: 9000, laterPoints: 4 }
const world = { id: 'cards' as const, title: 'Nobody can pay', body: 'Nobody can pay for anything. The tills are shut.', phase: 'on' as const, left: 2, dreamOff: 0, lines: [] }
const row = { id: 'row-1', story: 'permits' as const, here: 'Quorrow', other: 'Perrimund', phase: 'papers' as const, title: 'Quiet locks', body: '', left: 2, lines: [] }

/** All that may stand beside a card: what was missed, and the last seconds to decide. */
const noted = evening({ missed: { turns: 2, offers: ['Market stall'] } as unknown as Player['missed'] }, { phase: 'card', card: { ...offer, body: Array.from({ length: 6 }, () => offer.body).join(' ') } })

const Cafe = ({ card: { title, body } }: Parameters<typeof FORMS.property>[0]) => (
  <PaperCard
    form="deal" title={title} emblem={<Emblem name="toast" />} words={body}
    figures={<Figures first={{ value: '£22,000', what: 'to pay now' }} second={{ value: '-£250', what: 'every month' }} />}
    answers={<Answers busy={false} answers={[{ label: 'Make an offer', onPress: () => {} }, { label: 'Leave it', onPress: () => {} }]} />}
  />
)
const old = FORMS.property

/** As the game will deal one once its form is there: the same card, filled from `FORMS`, which has nothing but the old stage yet. */
function OnPaper({ late }: { late?: boolean }) {
  useState(() => {
    FORMS.property = Cafe
    if (late) useGame.setState(({ state }) => ({ state: state && { ...state, deadline: Date.now() + 15_000 } })) // from now, as the page was made a while ago
  })
  useEffect(() => {
    FORMS.property = Cafe
    return () => { FORMS.property = old }
  }, [])
  return <InGame />
}

/** The whole game as it lies over the board. */
export const moments: Drawn[] = [
  moment('turn', goodLife({ cashMoves: [{ change: -30_000, why: 'Student loan repaid' }] })),
  moment('turn in The Grind', evening({ cashMoves: [{ change: 2457, why: 'Payday' }] })),
  moment('deal', evening({}, { phase: 'card', card: offer })),
  { name: 'a deal on paper', state: evening({}, { phase: 'card', card: offer }), show: () => <OnPaper /> },
  { name: 'a deal on paper with notes', state: noted, show: () => <OnPaper late /> },
  { name: 'a deal on paper that others answer', state: { ...noted, waiting: ['rafe'] }, show: () => <OnPaper late /> },
  moment('choose', evening({}, { phase: 'choose' })),
  moment('press', goodLife({}, { phase: 'card', card: asked })),
  moment('others', theirs('roll')),
  moment('others with a card', theirs('card', { card: offer })),
  moment('everything beside the money', evening(beside, { world, row }), { mine: { hidden } }),
  moment('case to answer', goodLife({ boostTurns: 1 }, { suits: [suit({ fromId: 'rafe' })] })),
  moment('ready to buy', goodLife({ cash: 6_500_000, stamps: stamps(11), pos: 30 })),
  moment('casino', goodLife({}, { phase: 'card', card: card({ id: 'wheel', kind: 'casino', title: 'The wheel', body: 'Somebody has kept you a seat.', casino: casino() }) })),
  moment('longest', long(goodLife({ cash: 123_456_789 }, { world, row }))),
  moment('longest deal', long(evening({ cash: 123_456_789 }, { phase: 'card', card: offer }))),
  moment('paused', goodLife({}, { pause: { byId: 'rafe', agreed: ['rafe', 'me'], on: true, until: Date.now() + 600_000 } })),
  moment('asked to pause', evening({}, { pause: { byId: 'rafe', agreed: ['rafe'], on: false, until: Date.now() + 60_000 } })),
  moment('asked to pause with a card of others', long(theirs('card', { card: offer, pause: { byId: 'clem', agreed: ['clem'], on: false, until: Date.now() + 60_000 } }))),
  moment('last turns', goodLife({}, { closing: { left: 1, total: 2 } as GameState['closing'] })),
  moment('bay', goodLife(), { wide: true }),
  moment('bay with a card', evening({}, { phase: 'card', card: offer }), { wide: true }),
  moment('town', goodLife(), { town: 'rafe' }),
  moment('cut off', goodLife(), { status: 'reconnecting' }),
  moment('nothing at all', evening({ holdings: [], finances: { passive: 0, income: 0, expenses: 0, cashflow: 0 }, cash: 0 }, { turnId: 'marl', waiting: ['marl'], companies: [], players: evening().players.map((player) => (player.id === 'marl' ? { ...player, connected: false } : player)) })),
]
