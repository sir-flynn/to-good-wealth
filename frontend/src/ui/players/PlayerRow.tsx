import type { GameState, Player } from '../../net/protocol'
import { money, shortMoney } from '../../net/money'
import { priceNow } from '../../net/priceNow'
import { ProgressBar } from '../common/ProgressBar'
import text from '../common/text.module.css'
import { stampWords } from '../logic/dreamRoute'
import { SendGift } from '../gifts/SendGift'
import { dreamOf, raceOf } from '../logic/progress'
import { NAMES } from '../logic/standing'
import { playerStatus } from '../logic/status'
import { WhoCounts } from '../relying/WhoCounts'
import styles from './PlayerRow.module.css'
import { Swatch } from './Swatch'

interface Props { player: Player; state: GameState; myId: string }

export function PlayerRow({ player, state, myId }: Props) {
  const dream = dreamOf(state, player)
  const me = state.players.find(({ id }) => id === myId)
  return (
    <li className={styles.row}>
      <p className={styles.line}>
        <Swatch colour={player.colour} />
        <strong>{player.name}{player.id === myId && ' (you)'}{player.bot && ' (bot)'}</strong>
        <span>{money(player.cash)}</span>
      </p>
      <p className={`${text.quiet} ${styles.about}`}>
        <span>{player.ring === 'inner' && `${player.profession}. `}{playerStatus(player, state, myId)}, {stampWords(state, player)}{player.standing && `, ${NAMES[player.standing.name].toLowerCase()}`}</span>
        {dream && <span>{dream.name}, {shortMoney(priceNow(dream))}</span>}
      </p>
      <ProgressBar {...raceOf(state, player)} colour={player.colour} />
      <WhoCounts state={state} player={player} />
      {me && me !== player && <SendGift state={state} me={me} to={player} />}
    </li>
  )
}
