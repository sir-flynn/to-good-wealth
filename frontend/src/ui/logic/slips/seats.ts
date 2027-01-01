import type { GameState } from '../../../net/protocol'
import { secondTurn } from '../race'
import type { PublicSlips, SeatSlip } from '.'

const NOBODY = '' // so that it is said of them and not to them

/** What has just become of somebody, in front of everybody: for a round, or while a turn goes by. */
export const seatsSlips: PublicSlips<SeatSlip> = (state) => {
  const { players, turnNo, turnId, passed = [] } = state
  const lately = (turn: number | undefined) => Boolean(turn) && turnNo - turn! < players.length
  const slip = ({ id, name }: GameState['players'][number], key: string, turn: number, laptop: string, phone: string): SeatSlip => ({ key: `${key}-${id}`, rank: 'brought', words: `${name} ${laptop.charAt(0).toLowerCase()}${laptop.slice(1)}`, laptop, phone, until: 'round', playerId: id, turn })
  return players.flatMap((player) => [
    ...(lately(player.escapedTurn) ? [slip(player, 'out', player.escapedTurn, 'Has escaped The Grind', 'Escaped')] : []),
    ...(lately(player.dreamTurn) ? [slip(player, 'dream', player.dreamTurn!, 'Has their dream', 'Has a dream')] : []),
    ...(passed.some(({ playerId }) => playerId === player.id) ? [slip(player, 'passed', turnNo, 'Missed a turn', 'Missed a turn')] : []),
    ...(player.id === turnId && secondTurn(state, NOBODY) ? [slip(player, 'again', turnNo, 'Has a second turn', 'Goes again')] : []),
  ])
}
