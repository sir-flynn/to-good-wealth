import { useEffect, useRef } from 'react'
import type { GameState, Player } from '../net/protocol'
import { useGame, useMe } from '../net/store'
import { CornerTools } from '../settings/CornerTools'
import { Notices } from '../ui/common/Notices'
import { lookAlone, useBoard } from '../scene/store'
import { ChoicePanel } from './ChoicePanel'
import { Alone } from './dreams/Alone'
import { LOOK_CLOSELY } from './dreams/ChosenDream'
import styles from './Lobby.module.css'
import { Panel } from './Panel'
import { PlayerList } from './PlayerList'
import { RaceChoice } from './RaceChoice'
import { RoomHeader } from './RoomHeader'
import { StartBar } from './StartBar'
import { useUsualChoices } from './usualChoices'

export function Lobby() {
  const state = useGame((game) => game.state)
  const me = useMe()
  return state && me && <Table state={state} me={me} />
}

function Table({ state, me }: { state: GameState; me: Player }) {
  const hosting = state.hostId === me.id
  const choices = useRef<HTMLElement>(null)
  const alone = useBoard((board) => board.alone)
  useUsualChoices(state, me)
  useEffect(() => () => lookAlone(false), []) // the game has begun, or they have left
  // the keyboard goes back to the button that folded the panels away
  useEffect(() => {
    if (!alone) return
    return () => {
      let tries = 30 // the panels take a moment to come back into view, and cannot be stood on before
      const give = () => {
        if (!tries-- || document.activeElement !== document.body) return
        document.getElementById(LOOK_CLOSELY)?.focus({ preventScroll: true })
        requestAnimationFrame(give)
      }
      give()
    }
  }, [alone])
  return (
    <>
      <main className={styles.lobby} data-alone={alone || undefined} inert={alone}>
        <Panel className={styles.room} aria-label="Room">
          <RoomHeader code={state.code} />
          <RaceChoice state={state} hosting={hosting} />
          <PlayerList state={state} me={me} hosting={hosting} onChange={() => choices.current?.scrollIntoView()} />
        </Panel>
        <Panel ref={choices} className={styles.choices} aria-label="Your choices">
          <ChoicePanel state={state} me={me} />
        </Panel>
        <div className={styles.start}><StartBar state={state} me={me} /></div>
        <div className={styles.settings}><CornerTools /></div>
      </main>
      {alone && <Alone dream={state.dreams.find(({ id }) => id === me.dreamId)} />}
      <div className={styles.notices}><Notices /></div>
    </>
  )
}
