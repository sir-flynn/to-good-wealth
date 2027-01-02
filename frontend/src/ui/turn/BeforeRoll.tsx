import { Suspense, useEffect } from 'react'
import { partOf } from '../../part'
import { PartBoundary } from '../../PartBoundary'
import type { GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { InvitationSlip } from '../dinner/InvitationSlip'
import { TableSlip } from '../dinner/TableSlip'
import { HonourLetter } from '../honours/HonourLetter'
import { BuildLine } from '../landmarks/BuildLine'
import { caseToAnswer, openDecisions } from '../logic/decisions'
import { isLastRound, rollsLeft } from '../logic/closing'
import { EXTRA_DICE } from '../logic/dice'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'
import { passedNews } from '../logic/passed'
import { secondTurn } from '../logic/race'
import { scoreOf } from '../logic/standings'
import { isFull } from '../logic/slips/full'
import { HOMES, type Piece } from '../logic/slips/homes'
import { useFresh } from '../logic/slips/useFresh'
import { SleepingNews } from '../sleeping/SleepingNews'
import { usePlaces } from '../table/usePlaces'
import { HiddenAsked } from '../tax/HiddenAsked'
import styles from './BeforeRoll.module.css'
import { Decisions } from './Decisions'
import { First, useFirst } from './First'
import { LetterSlip } from './LetterSlip'
import { CASE_FIRST } from './caseFirst'
import type { ActionSender } from './useAction'
import { WhatIsNew } from './WhatIsNew'

/** Only on a last turn, so it is fetched when the last lap is called. */
export const LastBuys = partOf(() => import('../race/LastBuys'), 'LastBuys')

interface Turn { state: GameState; me: Player; mine: Mine | null }
interface Props extends ActionSender, Turn { pieces: Piece[] }

/** All that lies by the dice: what can be settled before they are thrown, each with a card behind it, and the whole of what is new. */
function useSlips({ state, me, mine }: Turn, pieces: Piece[], phone: boolean) {
  const news = pieces.filter(({ name, quiet, mark }) => !quiet && !mark && !HOMES[name].inside)
  const ready = dreamReady(state, me) && rollsLeft(state, me) > 0 && dreamOf(state, me)
  const said = [
    caseToAnswer(state, me) && CASE_FIRST,
    me.boostTurns > 0 && `${EXTRA_DICE} Choose how many to roll.`,
    secondTurn(state, me.id)?.short,
    ready && !me.reserved && `Reach ${ready.name} to buy it, ${dreamAhead(state, me)}. You cannot roll past it.`,
    ...(phone ? passedNews(state, me.id) : []), // place cards have room for a slip only on a laptop
  ].filter(Boolean)
  const sleeping = mine?.sleeping?.inCar
  const letters = [me.ministry?.news ?? me.taxes?.news, me.vat?.news].filter((news) => news !== undefined)
  const first = useFirst(state, me, phone)
  const last = isLastRound(state) && state.race && scoreOf(state, me.id) // as LastBuys has it
  const settling = openDecisions(state, me).length > 0 || pieces.some(({ name }) => name === 'part')
  const any = Boolean(news.length + said.length || settling || sleeping || letters.length || mine?.hidden?.asking || mine?.honours?.letter || mine?.dinner?.invitation || mine?.dinner?.table || last || first)
  const closing = useGame(({ status }) => status === 'open') && Boolean(state.closing)
  useEffect(() => { if (closing) LastBuys.fetch() }, [closing])
  return { any, news, said, sleeping, letters, first, last, dream: Boolean(ready || pieces.some(({ on, quiet }) => on === 'dream' && !quiet)) }
}

/** Whether there is anything to lay by the dice, and whether it is much. On a calm turn there is nothing, and finishing early is behind the flag. */
export function useBeside(turn: Turn, phone: boolean) {
  const pieces = useFresh(turn.state, turn.me, turn.mine)
  return { any: useSlips(turn, pieces, phone).any, full: isFull(turn, pieces) }
}

/** The slips by the dice. */
export function BeforeRoll({ state, me, mine, pieces, act, busy }: Props) {
  const { form } = usePlaces().places
  const { any, news, said, sleeping, letters, first, last, dream } = useSlips({ state, me, mine }, pieces, form !== 'laptop')
  return any && (
    <div className={styles.slips} data-paper="" data-on="paper" data-lifted={(form === 'upright' && dream) || undefined}>
      <div className={styles.all} data-part>
        {first && <First key={first.title} first={first} me={me} now={!caseToAnswer(state, me)} />}
        {said.map((words) => <p key={words as string} className={styles.said}>{words}</p>)}
        <Decisions state={state} me={me} act={act} busy={busy} />
        {mine?.honours?.letter && <ul aria-label="A letter that only you can see"><HonourLetter letter={mine.honours.letter} act={act} busy={busy} /></ul>}
        {mine?.dinner?.invitation && <ul aria-label="An invitation that only you can see"><InvitationSlip invitation={mine.dinner.invitation} act={act} busy={busy} /></ul>}
        {mine?.dinner?.table && <ul aria-label="Your table in the sky"><TableSlip table={mine.dinner.table} me={me} act={act} busy={busy} /></ul>}
        <HiddenAsked act={act} busy={busy} />
        {sleeping && <div className={styles.note}><SleepingNews act={act} busy={busy} /></div>}
        {letters.length > 0 && <ul aria-label="From the Ministry">{letters.map((news) => <LetterSlip key={news.title} news={news} to={me.name} />)}</ul>}
        <BuildLine state={state} me={me} />
        {last && <PartBoundary><Suspense><div className={styles.note}><LastBuys state={state} me={me} /></div></Suspense></PartBoundary>}
        {news.length > 0 && <WhatIsNew state={state} me={me} pieces={news} />}
      </div>
    </div>
  )
}
