import { useEffect } from 'react'
import type { GameState, Phase, Player } from '../../net/protocol'
import { useGame, useMyMove } from '../../net/store'
import { useClockNews } from '../closing/useClockNews'
import { useDreamNews } from '../closing/useDreamNews'
import { useLegacyNews } from '../craze/useLegacyNews'
import { openDecisions } from '../logic/decisions'
import { mendingOf } from '../logic/mending'
import { useOpening } from '../opening/useOpening'
import type { Moment, StageProps } from '../table/stages/props'
import { useArrival } from './First'
import { toMove } from './movePanel'
import { useSettled } from './settled'
import { useAction } from './useAction'
import { useHere } from './useHere'

/** A turn that is somebody else's is watched, and a card may be a letter, or make way for a question about a month that could not be paid for. */
function momentOf(stage: Moment | Phase, mine: boolean, asked: boolean, { card }: GameState): Moment {
  if (stage === 'roll' || stage === 'choose') return mine ? stage : 'watch'
  if (stage !== 'card' && stage !== 'lobby' && stage !== 'over') return stage
  return asked && mine ? 'sleeping' : card?.from ? 'letter' : 'card'
}

/** What a turn is at, and all that its panel needs to show it. There is one of these for as long as a game is on, so that the second half of a double tap is ignored whatever has taken the first button's place. */
export function useMove(state: GameState, me: Player, moving: boolean, /** A table with no room for a card beside its dice. */ phone = false) {
  const { act, busy } = useAction(state.card?.id)
  const mine = state.turnId === me.id
  const { buyer, carryOn } = useDreamNews(state, me, act)
  const { legacy, readLegacy } = useLegacyNews(state, me)
  const { started, readClock } = useClockNews(state)
  const opening = useOpening(state, me)
  const arrival = useArrival(state, me)
  const arrived = phone && !moving && state.phase === 'roll' && mine && arrival
  const asked = useGame((game) => game.mine?.sleeping?.question)
  const { pause, card } = state
  const stage = pause?.on ? 'paused' : buyer ? 'dream' : started ? 'clock' : legacy ? 'legacy' : opening ? 'opening' : arrived ? 'arrived' : moving ? 'moving' : state.phase
  const key = `${state.turnNo}-${stage}-${card?.id ?? ''}`
  const readers: Partial<Record<Moment | Phase, () => void>> = { dream: carryOn, clock: readClock, legacy: readLegacy, opening: opening?.carryOn, arrived: arrival?.read }
  const needed = useMyMove()
  const open = openDecisions(state, me).length
  const read = useSettled((settled) => settled.missed)
  const casino = card?.casino
  const spun = casino?.last && `${casino.spins} ${casino.lesson ?? ''}`
  const news = asked?.outcome?.text ?? (card && mendingOf(card)?.outcome?.text) ?? card?.row?.outcome?.text ?? spun ?? card?.approach?.reveal?.kind ?? card?.approach?.check?.title ?? card?.publicity?.outcome?.text ?? card?.craze?.outcome?.text

  // A move may come to somebody who is nowhere on the page, so bring keyboard users to it.
  useEffect(() => {
    if (needed && document.activeElement === document.body) toMove()
  }, [key, needed, card?.taken, news, open, read, me.cash])
  useHere(Boolean(me.still))

  const props: StageProps = { state, me, act, busy, waiting: needed, moment: key, onCarryOn: () => readers[stage]?.(), buyer: buyer ?? null, legacy: legacy ?? null, question: asked }
  return {
    props, stage, needed, moving, moment: momentOf(stage, mine, Boolean(asked), state),
    /** Changes with every question and everything that came of one, for what has to begin at its beginning again. */
    told: `${key} ${news} ${card?.taken ?? ''}`,
    /** News about a dream, the last lap or a gift, which waits for its reader whoever plays. */
    reading: Boolean(buyer || started || legacy),
  }
}

export type Move = ReturnType<typeof useMove>
