import type { GameState } from '../../net/protocol'
import text from '../common/text.module.css'
import { signed } from '../logic/fame'
import type { FinalePage } from '../logic/finale'
import { decidedBy, headline } from '../logic/verdict'
import { Swatch } from '../players/Swatch'
import { Count } from './Count'
import styles from './Finale.module.css'

interface Props { page: FinalePage; state: GameState; myId: string; /** Everything at once, for reduced motion. */ still: boolean }

/** One page of the end. */
export function FinaleContent({ page, state, myId, still }: Props) {
  switch (page.kind) {
    case 'day':
      return (
        <>
          <h1>The last day</h1>
          <p className={text.body}>That was the last turn. The dice go back in the box, somebody puts the kettle on, and everybody has a look at what they built.</p>
        </>
      )
    case 'loose': {
      const { end } = page
      const who = state.players.find(({ id }) => id === end.playerId)
      return (
        <>
          <h1>Loose ends</h1>
          <p className={text.note}>{end.kind === 'suit' ? 'One last case in court.' : `Something ${end.playerId === myId ? 'you' : who?.name ?? 'somebody'} kept quiet has come out.`}</p>
          <p className={text.body}>{end.kind === 'news' && end.playerId !== myId && who ? `${who.name} was told: “${end.text}”` : end.text}</p>
          {end.kind === 'news' && end.change !== undefined && <p><strong>Reputation {signed(end.change)}.</strong></p>}
        </>
      )
    }
    case 'years': {
      const { epilogue } = page
      const player = state.players.find(({ id }) => id === epilogue.playerId)
      return (
        <>
          <p className={text.quiet}>{epilogue.left ? 'And whoever had to go' : 'Ten years on'}</p>
          <h1 className={styles.name}>{player && <Swatch colour={player.colour} />}{epilogue.name}</h1>
          {epilogue.lines.map((line) => <p key={line} className={`${text.body} ${styles.line}`}>{line}</p>)}
        </>
      )
    }
    case 'count':
      return <Count state={state} ms={page.ms} still={still} />
    case 'winner':
      return (
        <>
          <h1>{headline(state, myId)}</h1>
          <p className={text.body}>{decidedBy(state) ?? 'And that is that.'}</p>
        </>
      )
  }
}
