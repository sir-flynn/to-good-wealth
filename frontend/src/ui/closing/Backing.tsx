import type { Card, GameState, Mine, Player } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { lastMoneyWords, rowWords, settledWords, stillToSay } from '../logic/backing'
import { Swatch } from '../players/Swatch'
import { QuarterList } from '../quarters/QuarterList'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'
import styles from './Backing.module.css'

interface Props extends ActionSender { card: Card; state: GameState; me: Player }

/** The last question of all, put to everybody at once: which quarter the money they have left stands behind. */
export function Backing(props: Props) {
  const backing = useGame((game) => game.mine?.backing)
  return <LastMoney {...props} backing={backing} />
}

/** The figures are for each of them to weigh up. None of the four is made to look like the wise one. */
export function LastMoney({ card, state, me, act, busy, backing }: Props & { /** Only this player knows it. */ backing?: Mine['backing'] }) {
  const { quarters = [] } = state
  if (!stillToSay(state, me.id, { backing })) {
    return (
      <Stage title={card.title} icon="kind:backing">
        <p className={backing?.quarter ? text.note : text.body} role="status">{settledWords(state, me, backing)}</p>
        <p className={text.quiet}>As things stand, before anybody's money is counted:</p>
        <QuarterList state={state} me={me} />
      </Stage>
    )
  }
  if (!backing) { // the page has yet to be told what they have, and must not leave the table waiting for good
    return (
      <Stage title={card.title} icon="kind:backing" actions={<ButtonRow><Button disabled={busy} onClick={() => act({ type: 'done' })}>Let the rules choose</Button></ButtonRow>}>
        <p className={text.body}>{card.body}</p>
      </Stage>
    )
  }
  const carried = me.holdings.some(({ arrived }) => arrived)
  return (
    <Stage title={card.title} icon="kind:backing"> {/* the answers scroll with the rest, or on a small phone they would hide what they are about */}
      <p className={text.note}>{lastMoneyWords(backing, state.race?.worth.quarter)}</p>
      <div className={styles.answers}>
        {quarters.map((quarter) => {
          const runner = state.players.find(({ id }) => id === quarter.runnerId)
          return (
            <Button key={quarter.id} className={styles.quarter} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'backQuarter', option: quarter.id })}>
              <span className={styles.name}>{runner && <Swatch colour={runner.colour} />}{quarter.name}<span className={text.hidden}>. </span></span>
              <span className={styles.detail}>{rowWords(state, quarter, me, backing)}</span>
            </Button>
          )
        })}
      </div>
      {carried && <p className={text.quiet}>What you brought out of The Grind counts only for what you have added to it since.</p>}
      <p className={text.quiet}>{card.body} What becomes of all you built changes nothing here.</p>
    </Stage>
  )
}
