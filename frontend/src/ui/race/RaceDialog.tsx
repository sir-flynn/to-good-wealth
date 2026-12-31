import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { placeNow, stageNews } from '../logic/closing'
import { flagWords, nextPoints } from '../logic/race'
import { LandmarksSection } from '../landmarks/LandmarksSection'
import { FinalStandings } from '../over/FinalStandings'
import { Podium } from '../over/Podium'
import { QuartersSection } from '../quarters/QuartersSection'
import { Swatch } from '../players/Swatch'
import { CourseBar } from './CourseBar'
import { NextPoints } from './NextPoints'
import { PointsLine } from './PointsLine'
import styles from './RaceDialog.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

/** The whole race: who has how many points and from where, what this player's next ones need, and what the flag does. */
export function RaceDialog({ state, me, onClose }: Props) {
  return (
    <Dialog title={state.encore ? 'How it ended' : 'The race'} onClose={onClose}>
      {state.encore ? <><Podium state={state} myId={me.id} /><FinalStandings state={state} myId={me.id} /></> : <Race state={state} me={me} />}
    </Dialog>
  )
}

function Race({ state, me }: Omit<Props, 'onClose'>) {
  const { scores = [], players, closing } = state
  const steps = nextPoints(state, me)
  return (
    <>
      <p className={closing ? text.note : text.body}>{closing ? stageNews(state, me) : flagWords(state)}</p>
      <Section title="Everybody's points">
        <ol className={styles.standings}>
          {scores.map((score) => {
            const player = players.find(({ id }) => id === score.playerId)
            return (
              <li key={score.playerId}>
                <p className={styles.who}>
                  <span className={styles.place}>{placeNow(state, score.playerId).place}</span>
                  {player && <Swatch colour={player.colour} />}
                  <strong>{score.name}{score.playerId === me.id && ' (you)'}</strong>
                  <span className={`${text.figure} ${styles.total}`}>{score.total}</span>
                </p>
                {player && <CourseBar state={state} player={player} className={styles.course} />}
                <PointsLine score={score} />
              </li>
            )
          })}
        </ol>
        <p className={`${text.quiet} ${styles.key}`}><i aria-hidden="true" />Striped points can still be lost. The rest are safe.{scores.some(({ inHand = 0 }) => inHand > 0) && ' Points in hand are for quarters, and only count at the end.'}</p>
      </Section>
      {steps.length > 0 && <Section title="Where your next points are"><NextPoints steps={steps} /></Section>}
      <QuartersSection state={state} me={me} />
      <LandmarksSection state={state} />
    </>
  )
}
