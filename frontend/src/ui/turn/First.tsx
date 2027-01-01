import { Suspense, useEffect, useState } from 'react'
import { partOf } from '../../part'
import { PartBoundary } from '../../PartBoundary'
import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { Mark } from '../table/Slip'
import { usePlaces } from '../table/usePlaces'
import { Dealt, Lying } from './Dealt'
import decision from './Decision.module.css'
import { useMissed } from './MissedNote'
import { Read, WELCOME } from './Read'
import { useSettled } from './settled'

export const Welcome = partOf(() => import('./Welcome'), 'Welcome')

const arrivedKey = ({ code, turnNo }: GameState) => `${code}-${turnNo}`

interface News { title: string; words?: string; read: () => void }

/** That this player has just left The Grind, until they have read it. */
export function useArrival(state: GameState, me: Player): News | null {
  const arrived = useSettled((settled) => settled.arrived)
  return me.escapedTurn === state.turnNo && arrived !== arrivedKey(state) ? { title: WELCOME, read: () => useSettled.setState({ arrived: arrivedKey(state) }) } : null
}

/** What a turn has to say before anything else, one card at a time: what happened while this player was away, and that they have left The Grind. On a phone that is the card of the move itself: see `ArrivedMoment`. */
export function useFirst(state: GameState, me: Player, phone: boolean): News | null {
  const missed = useMissed(state, me)
  const arrival = useArrival(state, me)
  const joined = useGame(({ status }) => status === 'open')
  useEffect(() => { if (joined && me.ring === 'inner') Welcome.fetch() }, [joined, me.ring]) // a part that fails to come has the page reload
  if (missed) return { title: 'While you were away', words: missed.words, read: missed.read }
  return phone ? null : arrival
}

interface Props { first: News; me: Player; /** It is the turn to read it, and not to answer a case. */ now: boolean }

/** A card that is dealt by itself where it leaves the bank book and the rest in reach, which a phone has no room for. It has a slip by the dice until it has been read: whoever closes it finds it there. */
export function First({ first: { title, words, read }, me, now }: Props) {
  const { form } = usePlaces().places
  const [Card, setCard] = useState<typeof Dealt | null>(() => (now && form === 'laptop' ? Lying : null))
  const close = () => setCard(null)
  return (
    <>
      {Card !== Lying && <Button className={decision.decision} aria-haspopup="dialog" onClick={() => setCard(() => Dealt)}><span className={decision.mark}><Mark /></span><span className={`${decision.told} ${decision.title}`}>{title}</span></Button>}
      {Card && (words
        ? <Card form="report" title={title} words={<p>{words}</p>} answers={<Read onRead={read} />} onClose={close} />
        : <PartBoundary><Suspense><Welcome as={Card} me={me} onRead={read} onClose={close} /></Suspense></PartBoundary>)}
    </>
  )
}
