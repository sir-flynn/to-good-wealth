import { type ReactNode, type RefObject, useEffect, useRef } from 'react'
import { CallVote } from '../closing/CallVote'
import { EncoreBar } from '../closing/EncoreBar'
import { useMoreBelow } from '../common/useMoreBelow'
import { PauseQuestion } from '../pause/PauseQuestion'
import { ToldContext } from '../table/PaperCard'
import { STAGES } from '../table/stages'
import styles from './ActionPanel.module.css'
import { MissedNote } from './MissedNote'
import { PassedNote } from './PassedNote'
import { QuietNote } from './QuietNote'
import type { Move } from './useMove'
import { Waiting } from './Waiting'

/** What a move is made of in either frame: questions to the whole table, the moment itself, and who is waited for. `below` stays in view under it. */
export function MoveParts({ move, content, inside, below, brief }: { move: Move; /** The part that scrolls. */ content?: RefObject<HTMLDivElement | null>; /** At the end of what scrolls. */ inside?: ReactNode; below?: ReactNode; /** Hardly any room, so who plays is left to their place card. */ brief?: boolean }) {
  const own = useRef<HTMLDivElement>(null)
  const scrolled = content ?? own
  const more = useMoreBelow(scrolled)
  const { props, stage, moment, moving, needed, reading, told } = move
  const { state, me, act, busy } = props
  const { pause } = state
  const Stage = STAGES[moment]
  const missed = <MissedNote state={state} me={me} /> // below a card, whose title and price must stay in view
  useEffect(() => { scrolled.current?.scrollTo(0, 0) }, [told, scrolled])
  return (
    <>
      {me.still && !pause?.on && <QuietNote />}
      {pause && !pause.on && <PauseQuestion state={state} pause={pause} myId={me.id} />}
      {!pause?.on && <CallVote state={state} me={me} act={act} busy={busy} />}
      {!pause?.on && <EncoreBar state={state} me={me} act={act} busy={busy} />}
      <div ref={scrolled} className={styles.content} data-more={more || undefined}>
        {stage !== 'card' && !reading && missed}
        {(stage === 'roll' || stage === 'choose') && <PassedNote state={state} myId={me.id} />}
        <ToldContext value={told}><Stage {...props} /></ToldContext>
        {stage === 'card' && missed}
        {inside}
      </div>
      {below}
      {!moving && !pause?.on && !(brief && !needed) && !(reading && !needed) && <Waiting state={state} myId={me.id} />}
    </>
  )
}
