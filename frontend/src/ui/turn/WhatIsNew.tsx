import { useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { DreamLifeNews } from '../dream/DreamLifeNews'
import { inOrder } from '../logic/slips'
import type { Piece } from '../logic/slips/homes'
import { readNews } from '../logic/slips/read'
import type { ThingName } from '../logic/things'
import { plural } from '../logic/words'
import { Dealt } from './Dealt'
import decision from './Decision.module.css'
import { toMove } from './movePanel'
import styles from './WhatIsNew.module.css'

const CALLED: Record<ThingName | 'post', string> = { dream: 'Your dream', book: 'Bank book', keys: 'Passive income', passport: 'Passport', shares: 'Shares', plate: 'Reputation', post: 'Your post' }

interface Props { state: GameState; me: Player; pieces: Piece[] }

/** The whole of what the slips have room for only a few words of, by the thing each is on, and whether to open it. Once it is closed all of it has been read, and it goes with its slips. */
export function WhatIsNew(props: Props) {
  const [open, setOpen] = useState(false)
  const close = () => {
    setOpen(false)
    readNews(props.state, props.me, props.pieces)
    setTimeout(() => { if (document.activeElement === document.body) toMove() }) // the button that it came from has gone
  }
  return (
    <>
      <Button className={decision.decision} aria-haspopup="dialog" onClick={() => setOpen(true)}>
        <span className={`${decision.told} ${styles.line}`}><b>Read the news</b> <span>{plural(props.pieces.length, 'piece')}</span></span>
      </Button>
      {open && <Dealt form="report" title="What is new" words={<News {...props} />} onClose={close} />}
    </>
  )
}

function News({ me, pieces }: Pick<Props, 'me' | 'pieces'>) {
  const things = [...new Set(inOrder(pieces).map(({ on }) => on))]
  return things.map((thing) => (
    <section key={thing} className={styles.thing}>
      <h2>{CALLED[thing]}</h2>
      {inOrder(pieces).filter(({ on }) => on === thing).map(({ name, words }) => (
        <div key={name} className={styles.piece}>{name === 'dreamLife' ? <DreamLifeNews me={me} /> : <p>{words}</p>}</div>
      ))}
    </section>
  ))
}
