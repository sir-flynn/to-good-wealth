import type { GameState, Mine, Player } from '../../net/protocol'
import { HonourLetter } from '../honours/HonourNews'
import { BuildLine } from '../landmarks/BuildLine'
import { caseToAnswer, openDecisions } from '../logic/decisions'
import { rollsLeft } from '../logic/closing'
import { EXTRA_DICE } from '../logic/dice'
import { dreamAhead, dreamReady } from '../logic/dreamRoute'
import { dreamOf } from '../logic/progress'
import { passedNews } from '../logic/passed'
import { secondTurn } from '../logic/race'
import { HOMES, type Piece } from '../logic/slips/homes'
import { LastBuys } from '../race/LastBuys'
import { lastBuys } from '../logic/lastBuys'
import { SleepingNews } from '../sleeping/SleepingNews'
import { usePlaces } from '../table/usePlaces'
import { HiddenAsked } from '../tax/HiddenAsked'
import { MinistryNews } from '../tax/MinistryNews'
import { VATNews } from '../vat/VATNews'
import styles from './BeforeRoll.module.css'
import { OnDusk } from './Dealt'
import { Decisions } from './Decisions'
import { First, isArriving } from './First'
import { useMissed } from './MissedNote'
import { CASE_FIRST } from './RollButtons'
import { useSettled } from './settled'
import type { ActionSender } from './useAction'
import { WhatIsNew } from './WhatIsNew'

interface Props extends ActionSender { state: GameState; me: Player; mine: Mine | null; pieces: Piece[] }

/** The slips by the dice: what can be settled before they are thrown, each with a card behind it, and the whole of what is new. On a calm turn there are none. */
export function BeforeRoll({ state, me, mine, pieces, act, busy }: Props) {
  const { form } = usePlaces().places
  const news = pieces.filter(({ name, quiet }) => !quiet && !HOMES[name].mark && !HOMES[name].inside)
  const again = secondTurn(state, me.id)
  const ready = dreamReady(state, me) && rollsLeft(state, me) > 0 && dreamOf(state, me)
  const lifted = form === 'upright' && Boolean(ready || pieces.some(({ on, quiet }) => on === 'dream' && !quiet))
  const said = [
    caseToAnswer(state, me) && CASE_FIRST,
    me.boostTurns > 0 && `${EXTRA_DICE} Choose how many to roll.`,
    again?.short,
    ready && !me.reserved && `Reach ${ready.name} to buy it, ${dreamAhead(state, me)}. You cannot roll past it.`,
    ...(form === 'laptop' ? [] : passedNews(state, me.id)), // place cards have room for a slip only on a laptop
  ].filter(Boolean)
  const sleeping = mine?.sleeping?.inCar
  const letters = Boolean(mine?.hidden?.asking || mine?.honours?.letter || me.ministry?.news || me.taxes?.news || me.vat?.news)
  const missed = useMissed(state, me)
  const first = missed !== null || isArriving(state, me, useSettled(({ arrived }) => arrived))
  const last = lastBuys(state, me)
  const settling = openDecisions(state, me).length > 0 || pieces.some(({ name }) => name === 'part')
  if (news.length + said.length === 0 && !settling && !sleeping && !letters && !last && !first) return <span className={styles.calm} hidden />
  return (
    <div className={styles.slips} data-paper="" data-on="paper" data-lifted={lifted || undefined}>
      <div className={styles.all} data-part>
        {first && <First state={state} me={me} now={!caseToAnswer(state, me)} />}
        {said.map((words) => <p key={words as string} className={styles.said}>{words}</p>)}
        <Decisions state={state} me={me} act={act} busy={busy} />
        {mine?.honours?.letter && <ul aria-label="A letter that only you can see"><HonourLetter letter={mine.honours.letter} act={act} busy={busy} /></ul>}
        <HiddenAsked act={act} busy={busy} />
        {sleeping && <div className={styles.note}><SleepingNews act={act} busy={busy} /></div>}
        <MinistryNews me={me} />
        <VATNews me={me} />
        <BuildLine state={state} me={me} />
        {last && <OnDusk><LastBuys state={state} me={me} /></OnDusk>}
        {news.length > 0 && <WhatIsNew state={state} me={me} pieces={news} />}
      </div>
    </div>
  )
}
