import type { Choice, Choosing, GameState } from '../../net/protocol'
import { useGame } from '../../net/store'
import { Button } from '../common/Button'
import text from '../common/text.module.css'
import { Fold } from '../help/Fold'
import { plural } from '../logic/words'
import { useAction } from '../turn/useAction'
import styles from './HowYouChose.module.css'

interface Props { state: GameState; myId: string }

/** How well this player chose, which only they are sent, and the scores that others have chosen to show. */
export function HowYouChose({ state, myId }: Props) {
  const chose = useGame((game) => game.mine?.chose)
  const shown = state.result?.shown ?? []
  if (!chose && shown.length === 0) return null
  return (
    <section className={styles.chose} aria-labelledby="chose-title">
      <h2 id="chose-title">{chose ? 'How well you chose' : 'How well they chose'}</h2>
      {chose && <Report chose={chose} />}
      {chose?.score !== undefined && <Showing state={state} myId={myId} />}
      {shown.length > 0 && (
        <ul className={styles.shown} aria-label="Scores shown to the table">
          {shown.map(({ playerId, score }) => (
            <li key={playerId}><span>{playerId === myId ? 'You' : nameOf(state, playerId)}</span><span className={text.figure}>{score}</span></li>
          ))}
        </ul>
      )}
    </section>
  )
}

/** Somebody who has left since still has their score in the result. */
const nameOf = ({ players, result }: GameState, id: string) =>
  players.find((player) => player.id === id)?.name ?? result?.scores.find(({ playerId }) => playerId === id)?.name ?? 'Somebody who left'

function Report({ chose: { score, judged, enough, best, worst, clues, luck } }: { chose: Choosing }) {
  return (
    <>
      {score === undefined
        ? <p><strong>Too few to score.</strong> {judged === 0 ? 'No choices' : plural(judged, 'choice')} counted, and it takes {enough}.</p>
        : <p className={styles.score}><span className={text.figure}>{score}</span> <span>out of 100, from {plural(judged, 'choice')}</span></p>}
      {luck && <p>{luck}</p>}
      {clues && clues.of > 0 && <p>Reading the clues: you spotted {clues.spotted} of {clues.of}.</p>}
      {best.length + worst.length > 0 && (
        <div className={styles.lists}>
          <Fold title={worst.length === 0 ? 'Your best choices' : best.length === 0 ? 'Your worst choices' : 'Your best and worst choices'}>
            <Choices title="Best" choices={best} />
            <Choices title="Worst" choices={worst} />
          </Fold>
        </div>
      )}
      <p className={text.quiet}>It goes by what you could have known, not by luck. It is no part of the points.</p>
    </>
  )
}

function Choices({ title, choices }: { title: string; choices: Choice[] }) {
  if (choices.length === 0) return null
  return (
    <>
      <h3 className={styles.heading}>{title}</h3>
      <ul className={styles.choices}>
        {choices.map(({ kind, round, title, chose, words }) => (
          <li key={`${kind}-${round}-${title}-${chose}`}>
            <span className={styles.round}>Round {round}</span>
            <span><strong>{title}.</strong> {chose} <span className={styles.words}>{words}</span></span>
          </li>
        ))}
      </ul>
    </>
  )
}

/** The way to show your own score, if anybody is there to see it. */
function Showing({ state: { players, result }, myId }: Props) {
  const { act, busy } = useAction()
  if (result?.shown?.some(({ playerId }) => playerId === myId)) return <p className={text.quiet} role="status">The table can see your score, and nothing else of this.</p>
  if (!players.some(({ id, bot }) => id !== myId && !bot)) return null
  return (
    <div className={styles.show}>
      <Button className={styles.button} aria-disabled={busy || undefined} onClick={() => act({ type: 'showChoosing' })}>Show my score to the table</Button>
      <p className={text.quiet}>Only you can see this. Showing it shares the score alone, and cannot be taken back.</p>
    </div>
  )
}
