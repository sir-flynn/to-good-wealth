import { useRef } from 'react'
import type { GameState, Player } from '../net/protocol'
import { useGame, useMe } from '../net/store'
import { CornerTools } from '../settings/CornerTools'
import { Notices } from '../ui/common/Notices'
import { ChoicePanel } from './ChoicePanel'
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
  useUsualChoices(state, me)
  return (
    <main className={styles.lobby}>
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
      <div className={styles.notices}><Notices /></div>
    </main>
  )
}
