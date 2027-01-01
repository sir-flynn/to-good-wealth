import type { Card, GameState, Mine, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { lastMoneyWords, rowWords } from '../logic/backing'
import { Answers } from '../table/Answers'
import { PaperCard } from '../table/PaperCard'
import { usePlaces } from '../table/usePlaces'
import type { ActionSender } from '../turn/useAction'
import styles from './LastQuestion.module.css'
import { QuarterMark } from './QuarterMark'

interface Props extends ActionSender { card: Card; state: GameState; me: Player; /** Only this player knows it. */ backing?: Mine['backing'] }

/** The figures are for each of them to weigh up. None of the four is made to look like the wise one. */
export function LastQuestion({ card, state, me, act, busy, backing }: Props) {
  const { quarters = [] } = state
  const { places, height } = usePlaces()
  const flat = places.form === 'side' || height < 760 // no room under the answers
  if (!backing) { // the page has yet to be told what they have, and must not leave the table waiting for good
    return <PaperCard form="report" title={card.title} words={<p className={styles.told}>{card.body}</p>} answers={<Answers only busy={busy} answers={[{ label: 'Let the rules choose', onPress: () => act({ type: 'done' }) }]} />} />
  }
  const foot = <p className={styles.foot}>Only you know what you choose, and nothing is spent.</p>
  const carried = me.holdings.some(({ arrived }) => arrived)
  return (
    <PaperCard
      form="story"
      title={card.title}
      words={
        <div className={styles.told}>
          <p>{lastMoneyWords(backing, state.race?.worth.quarter)}</p>
          {flat && foot}
          {carried && <p className={styles.small}>What you brought out of The Grind counts only for what you have added to it since.</p>}
          <p className={styles.small}>What becomes of all you built changes nothing here.</p>
        </div>
      }
      answers={
        <>
          <div className={styles.answers}>
            {quarters.map((quarter) => (
              <Button key={quarter.id} className={styles.quarter} cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'backQuarter', option: quarter.id })}>
                <QuarterMark id={quarter.id} />
                <span>
                  <span className={styles.name}>{quarter.name}<span className={text.hidden}>. </span></span>
                  <span className={styles.detail}>{rowWords(state, quarter, me, backing)}</span>
                </span>
              </Button>
            ))}
          </div>
          {!flat && foot}
        </>
      }
    />
  )
}
