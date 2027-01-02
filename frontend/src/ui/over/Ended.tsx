import type { GameState } from '../../net/protocol'
import styles from './Ended.module.css'
import { FinalStandings } from './FinalStandings'
import { Podium } from './Podium'

/** How it ended, once more, for a table that plays on. */
export const Ended = ({ state, myId }: { state: GameState; myId: string }) => <div className={styles.ended} data-on="dusk"><Podium state={state} myId={myId} /><FinalStandings state={state} myId={myId} /></div>
