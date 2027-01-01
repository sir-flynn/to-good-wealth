import type { CSSProperties } from 'react'
import { useGame } from '../../net/store'
import type { GameState, Player, Score } from '../../net/protocol'
import { CallTime } from '../closing/CallTime'
import text from '../common/text.module.css'
import { mayCallTime } from '../logic/calling'
import { placeNow, stageNews } from '../logic/closing'
import { sourcesOf } from '../logic/points'
import { flagAt, flagWords, nextPoints, secretWords } from '../logic/race'
import { LandmarksSection } from '../landmarks/LandmarksSection'
import { FinalStandings } from '../over/FinalStandings'
import { Podium } from '../over/Podium'
import { coversWords } from '../players/them'
import { Page, Pages, Part } from '../table/Pages'
import { Opened } from '../table/Opened'
import { QuartersSection } from '../quarters/QuartersSection'
import { type PublicPlayer, publicPlayer } from '../table/public'
import { useAction } from '../turn/useAction'
import { CourseBar } from './CourseBar'
import { NextPoints } from './NextPoints'
import { comebackWords } from './comebackWords'
import styles from './RaceDialog.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

/** The whole race: who has how many points and from where, what this player's next ones need, and what the flag does. */
export function RaceDialog({ state, me, onClose }: Props) {
  return (
    <Opened title={state.encore ? 'How it ended' : 'The race'} look="flag" onClose={onClose}>
      {state.encore ? <div className={styles.ended} data-on="dusk"><Podium state={state} myId={me.id} /><FinalStandings state={state} myId={me.id} /></div> : <Race state={state} me={me} onClose={onClose} />}
    </Opened>
  )
}

function Race({ state, me, onClose }: Props) {
  const steps = nextPoints(state, me)
  return (
    <Pages>
      <Page>
        <p className={state.closing ? text.note : undefined}>{state.closing ? stageNews(state, me) : flagWords(state)}</p>
        <Course state={state} myId={me.id} />
      </Page>
      <Page>
        {steps.length > 0 && <Part title="Where your next points are"><NextPoints steps={steps} /></Part>}
        <QuartersSection state={state} me={me} />
        <LandmarksSection state={state} />
        <FinishEarly state={state} me={me} onClose={onClose} />
        <Secrets />
      </Page>
    </Pages>
  )
}

/** Everybody on one scale, in the order of their seats, and one flag over them all. */
function Course({ state, myId }: { state: GameState; myId: string }) {
  const { scores = [], players, race } = state
  if (!race || scores.length === 0) return null
  const seated = players.flatMap((player) => { const score = scores.find(({ playerId }) => playerId === player.id); return score ? [{ score, them: publicPlayer(player) }] : [] })
  const gone = scores.filter(({ playerId }) => !players.some(({ id }) => id === playerId)).map((score) => ({ score, them: undefined }))
  const everybody: { score: Score; them?: PublicPlayer }[] = [...seated, ...gone]
  return (
    <section aria-label="Everybody's points">
      <div className={styles.course} style={{ '--flag': flagAt(state) } as CSSProperties}>
        <p className={styles.flag}><span className={text.hidden}>The flag stands at </span>{race.flag}<i aria-hidden="true" /></p>
        <ol>
          {everybody.map(({ score, them }) => (
            <li key={score.playerId}>
              <p className={styles.who}><strong>{score.name}{score.playerId === myId && ' (you)'}</strong> <span>{placeNow(state, score.playerId).place}</span></p>
              <p className={styles.bar}>{them && <CourseBar state={state} player={them} together />}<b>{score.total}</b></p>
              <p className={styles.from}><From score={score} them={them} me={score.playerId === myId} /></p>
            </li>
          ))}
        </ol>
      </div>
      <p className={styles.key}><i aria-hidden="true" />Striped points can still be lost. The rest are safe.{players.some(({ ring }) => ring === 'inner') && ' An outline is how near somebody is to leaving The Grind.'}{scores.some(({ inHand = 0 }) => inHand > 0) && ' Points in hand are for quarters, and only count at the end.'}</p>
    </section>
  )
}

/** "Freedom 10, Business and property 35", and what somebody may still earn that is on no ladder. */
function From({ score, them, me }: { score: Score; them?: PublicPlayer; me: boolean }) {
  const sources = sourcesOf(score).map(({ name, points }) => `${name} ${points}`)
  const words = [sources.join(', ') || (them?.ring === 'inner' ? '' : 'No points yet'), them?.ring === 'inner' ? coversWords(them, me) : '', ...(them ? comebackWords(them) : [])].filter(Boolean)
  return <>{words.map((line) => <span key={line}>{line}. </span>)}{(score.inHand ?? 0) > 0 && <span className={styles.hand}>In hand <b>{score.inHand}</b></span>}</>
}

function FinishEarly({ state, me, onClose }: Props) {
  const { act, busy } = useAction()
  const may = mayCallTime(state)
  if (!may || state.turnId !== me.id || state.phase !== 'roll') return null
  return (
    <div className={styles.finish}>
      <p>{may === 'skip' ? 'Everybody else has gone.' : 'The table can finish before the flag, if everybody agrees.'}</p>
      <CallTime state={state} me={me} busy={busy} act={(action) => { act(action); onClose() }} />
    </div>
  )
}

/** What may come out at the end, from what only this player is told. */
function Secrets() {
  const secrets = useGame(({ mine }) => mine?.secrets) ?? []
  if (secrets.length === 0) return null
  return (
    <Part title="What may come out at the end">
      <p>Only you can see this. Each of these may cost you points at the end.</p>
      <ul className={styles.secrets}>{secrets.map((secret, i) => <li key={i}>{secretWords(secret)}</li>)}</ul>
    </Part>
  )
}
