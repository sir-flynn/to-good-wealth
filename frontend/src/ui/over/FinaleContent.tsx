import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import type { FinalePage } from '../logic/finale'
import { Count } from './Count'
import { stepsOf } from './counting'
import styles from './Finale.module.css'
import { PlacePage } from './PlacePage'
import { QuartersPage } from './QuartersPage'
import { SecretPage } from './SecretPage'

interface Props { page: FinalePage; state: GameState; myId: string; /** Everything at once, for reduced motion. */ still: boolean; /** How much of it has been added up by now. */ step?: number }

/** One page of the end. */
export function FinaleContent({ page, state, myId, still, step = still ? stepsOf(page, state.result).most : 0 }: Props) {
  switch (page.kind) {
    case 'day':
      return (
        <>
          <h1>The last day</h1>
          <p>That was the last turn. The dice go back in the box, somebody puts the kettle on, and everybody has a look at what they built.</p>
        </>
      )
    case 'suit':
      return (
        <>
          <h1>One last case in court</h1>
          <p>{page.end.text}</p>
        </>
      )
    case 'count':
      return <Count state={state} step={step} still={still} />
    case 'quarters':
      return <QuartersPage page={page} state={state} myId={myId} open={step} still={still} />
    case 'secret':
      return <SecretPage end={page.end} after={page.after} state={state} myId={myId} />
    case 'left':
      return (
        <>
          <p className={text.quiet}>And whoever had to go</p>
          <h1 className={styles.name}>{page.epilogue.name}</h1>
          {page.epilogue.lines.map((line) => <p key={line} className={styles.line}>{line}</p>)}
        </>
      )
    case 'place':
      return <PlacePage finisher={page.finisher} known={page.known} state={state} myId={myId} />
  }
}
