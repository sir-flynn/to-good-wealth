import type { GameState, Player } from '../../../src/net/protocol'
import { useBoard } from '../../../src/scene/store'
import { useGame } from '../../../src/net/store'
import { Hud } from '../../../src/ui/Hud'
import { stamps } from '../../../src/ui/logic/testState'
import { useState } from 'react'
import type { Drawn } from '../moment'
import { evening, goodLife } from '../people'

/** How near everybody is, with whatever a place card may have to hold. */
function InGame() {
  useState(() => {
    useGame.setState({ status: 'open', letters: null })
    useBoard.setState({ wide: false, looking: false, picture: 'drawn' })
  })
  return <Hud />
}

const sums = (passive: number, expenses: number): Partial<Player> => ({ ring: 'inner', finances: { passive, expenses, income: 0, cashflow: 0 } })
const change = (state: GameState, ...patches: Partial<Player>[]): GameState => ({ ...state, players: state.players.map((player, i) => ({ ...player, ...patches[i] })) })
const LONGEST = 'Maximilian-Alexander'
const moment = (name: string, state: GameState): Drawn => ({ name: `seats ${name}`, state, show: () => <InGame /> })

const grind = change(evening(), sums(760, 1305), sums(820, 2050), sums(1305, 1450), sums(-250, 1900), sums(1999, 7420), sums(0, 2310))
const extremes = change(evening(), sums(1_414, 1_311), { ...sums(1_234_567, 1_371_741), name: LONGEST, honour: 'dame' as never }, { ...sums(-1_234_567, 7_305_000), stamps: stamps(3) }, { ...sums(-12_250, 112_305), name: 'Dame Wilhelmina-Jane' }, { ...sums(820, 2050), bot: false, connected: false, stamps: stamps(1) }, { ...sums(12_400, 31_250), bot: false, connected: true, still: true as never })

export const moments: Drawn[] = [
  moment('in The Grind', grind),
  moment('extremes', extremes),
  moment('extremes on the turn of another', { ...extremes, turnId: extremes.players[1].id, waiting: [extremes.players[1].id] }),
  moment('in The Good Life', change(goodLife(), {}, {}, sums(760, 1305))),
]
