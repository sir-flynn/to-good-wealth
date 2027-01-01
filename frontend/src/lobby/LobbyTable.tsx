import { type ReactNode, useEffect, useState } from 'react'
import type { GameState, Player } from '../net/protocol'
import { lookAlone, useBoard } from '../scene/store'
import { Notices } from '../ui/common/Notices'
import { Logo } from '../ui/Logo'
import { useLayout } from '../ui/useLayout'
import { Crew } from './Crew'
import { Alone } from './dreams/Alone'
import { ChosenDream, LOOK_CLOSELY } from './dreams/ChosenDream'
import { DreamRow } from './dreams/DreamRow'
import { type DreamChoice, useDreamChoice } from './dreams/useDreamChoice'
import { Invite } from './Invite'
import { LeaveLobby } from './LeaveLobby'
import styles from './Lobby.module.css'
import { type Page, Pages } from './Pages'
import { Paper } from './Paper'
import { PieceRow } from './PieceRow'
import { PlaceCards } from './PlaceCards'
import { PlayerList } from './PlayerList'
import { RaceChoice } from './RaceChoice'
import { StartBar } from './StartBar'
import { useUsualChoices } from './usualChoices'

interface Table { state: GameState; me: Player; /** Help, sound and settings. */ corner: ReactNode }
interface Props extends Table { hosting: boolean; choice: DreamChoice }

/** Everything there is before a game, for the host and for whoever has joined. */
export function LobbyTable({ state, me, corner }: Table) {
  const alone = useBoard((board) => board.alone)
  const choice = useDreamChoice(state, me)
  const layout = useLayout()
  useUsualChoices(state, me)
  useEffect(() => () => lookAlone(false), []) // the game has begun, or they have left
  // the keyboard goes back to the button that folded the papers away
  useEffect(() => {
    if (!alone) return
    return () => {
      let tries = 30 // the papers take a moment to come back into view, and cannot be stood on before
      const give = () => {
        if (!tries-- || document.activeElement !== document.body) return
        document.getElementById(LOOK_CLOSELY)?.focus({ preventScroll: true })
        requestAnimationFrame(give)
      }
      give()
    }
  }, [alone])
  const Laid = layout === 'laptop' ? Wide : Narrow
  return (
    <>
      <main className={layout === 'laptop' ? styles.wide : styles.narrow} aria-label="Before the game" data-alone={alone || undefined} inert={alone}>
        <Laid state={state} me={me} corner={corner} hosting={state.hostId === me.id} choice={choice} />
      </main>
      {alone && <Alone dream={choice.dream} />}
      <div className={styles.notices}><Notices /></div>
    </>
  )
}

/** A laptop: the dream at the left and the race at the right, under everybody's place card. */
function Wide({ state, me, corner, hosting, choice }: Props) {
  return (
    <>
      <section className={styles.choices} aria-label="Your dream">
        {choice.dream && <div className={styles.dream} data-on="paper"><ChosenDream dream={choice.dream} others={choice.others} onSurprise={choice.onSurprise} /></div>}
        <DreamRow choice={choice} />
      </section>
      <div className={styles.room}>
        <Paper className={styles.race} aria-label="The game">
          <Invite code={state.code} />
          <div className={styles.part}><RaceChoice state={state} hosting={hosting} /></div>
          <div className={styles.part}><PieceRow state={state} me={me} /></div>
        </Paper>
        <div className={styles.start}>
          <StartBar state={state} me={me} />
          <LeaveLobby className={styles.leave} />
        </div>
      </div>
      <header className={styles.top}>
        <Logo variant="mark" className={styles.mark} />
        <PlaceCards state={state} me={me} hosting={hosting} />
        <div className={styles.corner}>{corner}</div>
      </header>
    </>
  )
}

/** A phone held either way: everybody in one row, and two pages with the way on beneath them. A guest has nothing to arrange, and begins with their own choices. */
function Narrow({ state, me, corner, hosting, choice }: Props) {
  const [page, setPage] = useState<Page>(hosting ? 'table' : 'choices')
  return (
    <>
      <header className={styles.head}>
        <Invite code={state.code} />
        <div className={styles.corner}>{corner}</div>
      </header>
      <div className={styles.crew}>
        <Crew
          state={state}
          me={me}
          onOpen={() => {
            setPage('table')
            requestAnimationFrame(() => document.getElementById('players-title')?.focus())
          }}
        />
      </div>
      <Pages page={page} onPage={setPage}>
        {page === 'table' ? (
          <Paper className={styles.sheet} aria-label="The table">
            <PlayerList state={state} me={me} hosting={hosting} />
            <div className={styles.part}><RaceChoice state={state} hosting={hosting} /></div>
            <div className={styles.part}><LeaveLobby /></div>
          </Paper>
        ) : (
          <div className={styles.choosing}>
            <div className={styles.sheet} data-on="paper">
              {choice.dream && <ChosenDream dream={choice.dream} others={choice.others} onSurprise={choice.onSurprise} />}
              <div className={`${styles.part} ${styles.piece}`}><PieceRow state={state} me={me} /></div>
            </div>
            <DreamRow choice={choice} />
          </div>
        )}
      </Pages>
      <div className={styles.foot}><StartBar state={state} me={me} /></div>
    </>
  )
}
