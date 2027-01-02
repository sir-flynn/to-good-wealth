import type { GameState, Player } from '../../net/protocol'
import { placeNow } from '../logic/closing'
import { onSeats, type SeatSlip } from '../logic/slips'
import { scoreOf } from '../logic/standings'
import { playerStatus } from '../logic/status'
import { Crew, Seat } from './Seat'
import { publicPlayer } from './public'
import { usePlaces } from './usePlaces'

interface Props {
  state: GameState
  me: Player
  slips: SeatSlip[]
  /** With whose card was pressed, or nobody's where one button stands for all. */
  onOpen: (playerId?: string) => void
}

const AWAY = /^(Gone|Disconnected|Misses)/

/** Everybody at the table: each by themselves where there is room, in the order they sit in, and else in one button with this player first. */
export function Seats({ state, me, slips, onOpen }: Props) {
  const { form } = usePlaces().places
  const laptop = form === 'laptop'
  const shown = onSeats(slips)
  const players = laptop ? state.players : [me, ...state.players.filter(({ id }) => id !== me.id)]
  const seats = players.map((player, seat) => {
    const { place, shared } = placeNow(state, player.id)
    const score = scoreOf(state, player.id) // there is none once the table plays on after the end
    const own = player.id === me.id
    const status = playerStatus(player, state, me.id)
    return {
      player: publicPlayer(player), seat, points: score?.total, flag: state.race?.flag, me: own, playing: player.id === state.turnId,
      standing: own && me.ring === 'outer' && score ? `${shared ? 'level ' : ''}${place}` : undefined,
      away: AWAY.test(status) ? status.replace(/,.*/, '') : undefined, slip: shown.find(({ playerId }) => playerId === player.id),
    }
  })
  if (!laptop) return <Crew seats={seats} onOpen={() => onOpen()} />
  return seats.map((seat) => <Seat key={seat.player.id} {...seat} onOpen={() => onOpen(seat.player.id)} />)
}
