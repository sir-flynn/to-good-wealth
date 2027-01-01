import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { CaseStory } from '../court/CaseStory'
import { useVerdictNews } from '../court/useVerdictNews'
import { DreamLifeNews } from '../dream/DreamLifeNews'
import { inOrder } from '../logic/slips'
import type { Piece } from '../logic/slips/homes'
import type { ThingName } from '../logic/things'
import { plural } from '../logic/words'
import { Dealt, OnDusk } from './Dealt'
import decision from './Decision.module.css'
import styles from './WhatIsNew.module.css'

const CALLED: Record<ThingName, string> = { dream: 'Your dream', book: 'Bank book', keys: 'Passive income', passport: 'Passport', shares: 'Shares', plate: 'Reputation' }

interface Props { state: GameState; me: Player; pieces: Piece[] }

/** The whole of what the slips have room for only a few words of, by the thing each is on, and whether to open it. */
export function WhatIsNew(props: Props) {
  const [open, setOpen] = useState(false)
  const close = () => setOpen(false)
  return (
    <>
      <Button className={decision.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className={`${decision.told} ${styles.line}`}><b>Read the news</b> <span>{plural(props.pieces.length, 'piece')}</span></span>
      </Button>
      {open && <Dealt form="report" title="What is new" words={<News {...props} />} onClose={close} />}
    </>
  )
}

/** A part of it that has more to it than words. */
function More({ name, state, me }: Pick<Props, 'state' | 'me'> & Pick<Piece, 'name'>) {
  const ended = useVerdictNews(state, me)
  if (name !== 'verdict') return null
  return ended.map((suit) => <OnDusk key={suit.id}><CaseStory suit={suit} state={state} me={me} /></OnDusk>)
}

export function News({ state, me, pieces }: Props) {
  const things = [...new Set(inOrder(pieces).map(({ on }) => on))]
  return things.map((thing) => (
    <section key={thing} className={styles.thing}>
      <h2>{CALLED[thing]}</h2>
      {inOrder(pieces).filter(({ on }) => on === thing).map(({ name, words }) => (
        <div key={name} className={styles.piece}>
          {name === 'dreamLife' ? <DreamLifeNews me={me} /> : <p>{words}</p>}
          <More name={name} state={state} me={me} />
        </div>
      ))}
    </section>
  ))
}
