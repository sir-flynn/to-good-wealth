import { money } from '../../net/money'
import type { Sleeping } from '../../net/protocol'
import { useGame } from '../../net/store'
import { AnswerButton } from '../common/AnswerButton'
import text from '../common/text.module.css'
import { sleepingLine, sleepingSoFar } from '../logic/sleeping'
import { useFetchPapers } from '../table/papers/usePapers'
import { Decision } from '../turn/Decision'
import styles from '../turn/Decisions.module.css'
import type { ActionSender } from '../turn/useAction'
import { HelpLink } from './HelpLink'

export function SleepingNews(props: ActionSender) {
  const sleeping = useGame((game) => game.mine?.sleeping)
  useFetchPapers() // here, since this is asked before every roll
  return sleeping ? <Away sleeping={sleeping} {...props} /> : null
}

/** At the start of a turn: how it is going, and the way home. */
export function Away({ sleeping, act, busy }: ActionSender & { sleeping: Sleeping }) {
  const { news, inCar, goHome } = sleeping
  const line = sleepingLine(sleeping)
  return (
    <>
      {news && <p className={text.body}>{news}</p>}
      {inCar ? (
        <ul className={styles.list} aria-label="Only you can see this">
          <Decision title="Where you are sleeping" detail={`${line} Go home, or ask for help?`} sheet="Where you are sleeping">
            <p className={text.body}>{line}</p>
            <p className={text.quiet}>{sleepingSoFar(sleeping)} Only you can see this.</p>
            <AnswerButton label="Ask for help" detail="Free. You are indoors tonight, and your home costs half for two paydays." short={0} busy={busy} onClick={() => act({ type: 'goHome', option: 1 })} />
            <AnswerButton label="Go home" detail={goHome > 0 ? money(goHome) : 'Free'} short={0} busy={busy} onClick={() => act({ type: 'goHome', option: 0 })} />
            <HelpLink />
          </Decision>
        </ul>
      ) : line && <p className={text.quiet}>{line}</p>}
    </>
  )
}
