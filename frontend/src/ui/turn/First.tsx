import { Suspense, useEffect, useState } from 'react'
import { partOf } from '../../part'
import { PartBoundary } from '../../PartBoundary'
import type { GameState, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { Mark } from '../table/Slip'
import { usePlaces } from '../table/usePlaces'
import { Dealt } from './Dealt'
import decision from './Decision.module.css'
import { useMissed } from './MissedNote'
import { Read, WELCOME } from './Read'
import { useSettled } from './settled'

export const Welcome = partOf(() => import('./Welcome'), 'Welcome')

const arrivedKey = ({ code, turnNo }: GameState) => `${code}-${turnNo}`
const isReading = () => typeof document !== 'undefined' && document.querySelector('dialog[open]') !== null

/** What a turn has to say before anything else, one card at a time: what happened while this player was away, and that they have left The Grind. */
export function useFirst(state: GameState, me: Player) {
  const missed = useMissed(state, me)
  const arrived = useSettled((settled) => settled.arrived)
  const joined = useGame(({ status }) => status === 'open')
  useEffect(() => { if (joined && me.ring === 'inner') Welcome.fetch() }, [joined, me.ring]) // a part that fails to come has the page reload
  if (missed) return { title: 'While you were away', words: missed.words, read: missed.read }
  return me.escapedTurn === state.turnNo && arrived !== arrivedKey(state) ? { title: WELCOME, read: () => useSettled.setState({ arrived: arrivedKey(state) }) } : null
}

interface Props { first: NonNullable<ReturnType<typeof useFirst>>; me: Player; /** It is the turn to read it, and not to answer a case. */ now: boolean }

/** A card that is dealt by itself where it leaves the bank book and the rest in reach, which a phone has no room for. It has a slip by the dice until it has been read: whoever closes it finds it there, and so does whoever had a sheet open when it came. */
export function First({ first: { title, words, read }, me, now }: Props) {
  const { form } = usePlaces().places
  const [open, setOpen] = useState(() => now && form === 'laptop' && !isReading())
  const close = () => setOpen(false)
  return (
    <>
      <Button className={decision.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}><span className={decision.mark}><Mark /></span><span className={`${decision.told} ${decision.title}`}>{title}</span></Button>
      {open && (words
        ? <Dealt form="report" title={title} words={<p>{words}</p>} answers={<Read onRead={read} />} onClose={close} />
        : <PartBoundary><Suspense><Welcome me={me} onRead={read} onClose={close} /></Suspense></PartBoundary>)}
    </>
  )
}
