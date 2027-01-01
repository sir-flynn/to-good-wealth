import { useEffect, useState } from 'react'
import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { Icon } from '../common/Icon'
import { useOpenPanel } from '../panels'
import type { Box } from '../table/places'
import { publicPlayer } from '../table/public'
import type { Laid } from '../table/usePlaces'
import { WhyNoVisits } from '../towns/VisitTown'
import { useAt } from './at'
import { Doings } from './Doings'
import { PlaceCard } from './PlaceCard'
import { PlayerRow } from './PlayerRow'
import { Opened } from '../table/Opened'
import { useWindow } from '../table/useWindow'
import text from '../common/text.module.css'
import styles from './TableDialog.module.css'

interface Props { state: GameState; me: Player; onClose: () => void }

const CARD = 474
const GAP = 6 // between one place card and the next, and under them

const seatName = (seat: number) => `seat ${seat + 1}` as const

/** Right under its own place card, with the other cards left as they are. */
function underSeat({ places, height }: Laid, seat: number): Box | undefined {
  const [own, last] = [places.at[seatName(seat)], Object.entries(places.at).filter(([name]) => name.startsWith('seat')).at(-1)?.[1]]
  if (!own || !last) return undefined
  const left = Math.max(GAP, Math.min(own[0], Math.max(last[2], CARD + GAP) - CARD))
  return [left, own[3] + GAP, left + CARD, height - 26]
}

/** One place card, opened from where it stands, or everybody in a list. Only a wide window has room for the one. */
export function TableDialog(props: Props) {
  const [seat] = useState(() => useAt.getState().seat)
  useEffect(() => useAt.setState({ seat: null }), [])
  const { places: { form } } = useWindow()
  const at = props.state.players.findIndex(({ id }) => id === seat)
  return at >= 0 && form === 'laptop' ? <One {...props} seat={at} /> : <Everybody {...props} seat={seat ?? undefined} />
}

export function One({ state, me, onClose, seat }: Props & { seat: number }) {
  const player = state.players[seat]
  const mine = player.id === me.id
  const laid = useWindow({ seats: state.players.length, playing: state.phase === 'over' ? -1 : state.players.findIndex(({ id }) => id === state.turnId) })
  const [own, box] = [laid.places.at[seatName(seat)], underSeat(laid, seat)]
  return (
    <Opened
      title={mine ? 'You' : player.name} look="place" onClose={onClose} at={() => box}
      beside={own && box && <span className={styles.neck} style={{ left: own[0] - box[0], width: own[2] - own[0], borderColor: player.colour }} aria-hidden="true" />}
    >
      <PlaceCard them={publicPlayer(player)} state={state} me={mine}>
        <WhyNoVisits />
        <Doings state={state} me={me} id={player.id} onVisit={onClose} />
      </PlaceCard>
    </Opened>
  )
}

/** In the order of the seats, which never changes. One of them is open at a time: to begin with whoever is playing, or the first of the others. */
export function Everybody({ state, me, onClose, seat }: Props & { seat?: string }) {
  const show = useOpenPanel()
  const others = state.players.filter(({ id }) => id !== me.id)
  const [opened, setOpened] = useState<string | undefined>(seat ?? (state.phase !== 'over' && others.find(({ id }) => id === state.turnId) || others[0])?.id)
  return (
    <Opened
      title="Everybody" look="everybody" onClose={onClose} at={wholeWindow}
      beside={state.race && <p className={styles.flag}><Icon name="flag" size={24} weight={8} /><span className={text.hidden}>The flag stands at</span> {state.race.flag}</p>}
      more={state.race && <Button className={styles.race} aria-haspopup="dialog" onClick={() => show('race')}>{state.encore ? 'How it ended' : 'The race'}</Button>}
    >
      <WhyNoVisits />
      <ul className={styles.list}>
        {state.players.map((player) => (
          <PlayerRow key={player.id} them={publicPlayer(player)} state={state} me={player.id === me.id} open={opened === player.id} onToggle={() => setOpened(opened === player.id ? undefined : player.id)}>
            <Doings state={state} me={me} id={player.id} onVisit={onClose} />
          </PlayerRow>
        ))}
      </ul>
    </Opened>
  )
}

/** On a phone the list takes the place of the cards it is about. */
const wholeWindow = ({ places: { form, sheet }, width, height }: Laid): Box => (form === 'laptop' ? [(width - 640) / 2, sheet[1], (width + 640) / 2, sheet[3]] : [form === 'upright' ? sheet[0] : 0, 0, form === 'upright' ? sheet[2] : width, height])
