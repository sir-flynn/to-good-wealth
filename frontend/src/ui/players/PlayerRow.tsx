import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import text from '../common/text.module.css'
import { stampWords } from '../logic/dreamRoute'
import { SendGift } from '../gifts/SendGift'
import { HonourMark } from '../honours/HonourMark'
import { CourseBar } from '../race/CourseBar'
import { dreamOf } from '../logic/progress'
import { scoreOf } from '../logic/standings'
import { NAMES } from '../logic/standing'
import { playerStatus } from '../logic/status'
import { plural } from '../logic/words'
import { WhoCounts } from '../relying/WhoCounts'
import { VisitTown } from '../towns/VisitTown'
import styles from './PlayerRow.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string; /** The camera has gone to their town, so whatever is in front of it should go. */ onVisit?: () => void }

export function PlayerRow({ player, state, myId, onVisit }: Props) {
  const dream = dreamOf(state, player)
  const score = scoreOf(state, player.id)
  const me = state.players.find(({ id }) => id === myId)
  return (
    <li className={styles.row}>
      <p className={styles.line}>
        <Swatch colour={player.colour} />
        <strong>{player.name}{player.id === myId && ' (you)'}{player.bot && ' (bot)'}</strong>
        <HonourMark player={player} size={18} />
        {score && <span className={styles.points}>{plural(score.total, 'point')}</span>}
        <span>{money(player.cash)}</span>
      </p>
      <p className={`${text.quiet} ${styles.about}`}>
        <span>{player.ring === 'inner' && `${player.profession}. `}{playerStatus(player, state, myId)}, {stampWords(state, player)}{player.standing && `, ${NAMES[player.standing.name].toLowerCase()}`}</span>
        {dream && <span>{dream.name}, {shortMoney(priceNow(dream))}</span>}
      </p>
      {score && <CourseBar state={state} player={player} />}
      <WhoCounts state={state} player={player} />
      <VisitTown player={player} mine={player.id === myId} onVisit={onVisit} />
      {me && me !== player && <SendGift state={state} me={me} to={player} />}
    </li>
  )
}
