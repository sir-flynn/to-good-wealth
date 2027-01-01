import { type ReactNode, useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Answers } from '../table/Answers'
import { Dealt, type DealtCard } from './Dealt'
import decision from './Decision.module.css'
import { DOOR } from './emblems'
import { useMissed } from './MissedNote'
import { useSettled } from './settled'
import { arrivedKey, EachPayday, WelcomeWords } from './Welcome'

interface Props extends Pick<DealtCard, 'emblem' | 'figures'> { title: string; words: ReactNode; /** It is the turn to read it, and not to answer a case. */ now: boolean; onRead: () => void }

const isReading = () => typeof document !== 'undefined' && document.querySelector('dialog[open]') !== null

/** A card that is dealt by itself, and has a slip by the dice until it has been read: whoever closes it finds it there, and so does whoever had a sheet open when it came. */
function Told({ now, title, onRead, ...card }: Props) {
  const [open, setOpen] = useState(() => now && !isReading())
  return (
    <>
      <Button className={decision.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}><span className={decision.told}>{title}</span></Button>
      {open && <Dealt {...card} form="report" title={title} answers={<Answers busy={false} answers={[{ label: 'Carry on', onPress: onRead }]} />} onClose={() => setOpen(false)} />}
    </>
  )
}

/** What a turn has to say before anything else, one card at a time: what happened while this player was away, and that they have left The Grind. */
export function First({ state, me, now }: { state: GameState; me: Player; now: boolean }) {
  const missed = useMissed(state, me)
  const arrived = useSettled((settled) => settled.arrived)
  if (missed) return <Told key="missed" now={now} title="While you were away" words={<p>{missed.words}</p>} onRead={missed.read} />
  if (!isArriving(state, me, arrived)) return null
  return <Told key="arrived" now={now} title="Welcome to The Good Life" emblem={DOOR} words={<WelcomeWords me={me} />} figures={<EachPayday me={me} />} onRead={() => useSettled.setState({ arrived: arrivedKey(state) })} />
}

export const isArriving = (state: GameState, me: Player, arrived: string) => me.escapedTurn === state.turnNo && arrived !== arrivedKey(state)
