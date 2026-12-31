import { useGame } from '../../net/store'
import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { placeNow, stageNews } from '../logic/closing'
import { flagWords, nextPoints, secretWords, stillOpen } from '../logic/race'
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
      {state.encore ? <div className={styles.ended}><Podium state={state} myId={me.id} /><FinalStandings state={state} myId={me.id} /></div> : <Race state={state} me={me} />}
    </Dialog>
  )
}

function Race({ state, me }: Omit<Props, 'onClose'>) {
  const { scores = [], players, closing } = state
  const steps = nextPoints(state, me)
  const secrets = useGame((game) => game.mine?.secrets) ?? []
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
                {player && stillOpen(player).map((line) => <p key={line} className={styles.open}>{line}</p>)}
              </li>
            )
          })}
        </ol>
        <p className={`${text.quiet} ${styles.key}`}><i aria-hidden="true" />Striped points can still be lost. The rest are safe.{players.some(({ ring }) => ring === 'inner') && ' An outline is how near somebody is to leaving The Grind.'}{scores.some(({ inHand = 0 }) => inHand > 0) && ' Points in hand are for quarters, and only count at the end.'}</p>
      </Section>
      {steps.length > 0 && <Section title="Where your next points are"><NextPoints steps={steps} /></Section>}
      <QuartersSection state={state} me={me} />
      <LandmarksSection state={state} />
      {secrets.length > 0 && (
        <Section title="What may come out at the end">
          <p className={text.body}>Only you can see this. Each of these may cost you points at the end.</p>
          <ul className={styles.secrets}>
            {secrets.map((secret, i) => <li key={i}>{secretWords(secret)}</li>)}
          </ul>
        </Section>
      )}
    </>
  )
}
