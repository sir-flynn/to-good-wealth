import type { ReactNode } from 'react'
import type { GameState, Player } from '../../src/net/protocol'
import { placeNow } from '../../src/ui/logic/closing'
import { scoreOf } from '../../src/ui/logic/standings'
import type { SeatSlip, Slip } from '../../src/ui/logic/slips'
import { type ThingName, thingsOf } from '../../src/ui/logic/things'
import { IconButton } from '../../src/ui/common/IconButton'
import { DiceBlock } from '../../src/ui/table/DiceBlock'
import { FACES } from '../../src/ui/table/faces'
import type { Moment } from '../../src/ui/table/places'
import { publicPlayer } from '../../src/ui/table/public'
import { Crew, Seat } from '../../src/ui/table/Seat'
import { Table } from '../../src/ui/table/Table'
import { Thing } from '../../src/ui/table/Thing'
import { usePlace, usePlaces } from '../../src/ui/table/usePlaces'

const nothing = () => {}

interface Props {
  state: GameState
  /** A card on the table, from ui/table/forms or a `PaperCard` filled by hand, and what it is about. */
  card?: ReactNode
  touched?: ThingName
  story?: boolean
  need?: number
  least?: number
  folded?: boolean
  slips?: Partial<Record<ThingName, Slip[]>>
  seatSlips?: SeatSlip[]
  strip?: ReactNode
  opened?: ReactNode
  /** Beside the board, such as the small card of somebody else's turn. */
  board?: ReactNode
}

/** A whole table round one thing to look at, as the game will lay it. */
export function Whole({ state, card, touched, story, need, least, folded, slips = {}, seatSlips = [], strip, opened, board }: Props) {
  const me = state.players.find(({ id }) => id === 'me')!
  const mine = state.turnId === 'me'
  const dealt = Boolean(card)
  const moment: Moment = { ring: me.ring, seats: state.players.length, playing: state.players.findIndex(({ id }) => id === state.turnId), dealt, touched, story, need, least, folded, strip: Boolean(strip) && !dealt }
  const upright = innerHeight >= innerWidth // the heights given are those of a phone
  return (
    <Table
      moment={upright ? moment : { ...moment, need: undefined, least: undefined }}
      mine={mine}
      move={card ?? (mine && <DiceBlock choices={[me.ring === 'inner' ? 1 : 2]} busy={false} onRoll={nothing} />)}
      things={thingsOf(me).map((name) => {
        const { nameOf, Shown } = FACES[name]
        return <Thing key={name} thing={name} name={nameOf(state, me)} slips={slips[name]} onOpen={nothing}>{(lies) => <Shown state={state} me={me} lies={lies} />}</Thing>
      })}
      seats={<Seats state={state} me={me} slips={seatSlips} />}
      corner={<Corner flag={state.race?.flag} />}
      strip={strip}
      board={board}
      opened={opened}
    />
  )
}

/** Each by itself where there is room, and else all in one button. */
function Seats({ state, me, slips }: { state: GameState; me: Player; slips: SeatSlip[] }) {
  const { form } = usePlaces().places
  const { place, shared } = placeNow(state, me.id)
  const seats = state.players.map((player, seat) => ({
    player: publicPlayer(player), seat, points: scoreOf(state, player.id)?.total ?? 0, me: player.id === me.id, playing: player.id === state.turnId,
    standing: player.id === me.id && me.ring === 'outer' ? `${shared ? 'level ' : ''}${place}` : undefined, slip: slips.find(({ playerId }) => playerId === player.id),
  }))
  return form === 'laptop' ? seats.map((seat) => <Seat key={seat.player.id} {...seat} onOpen={nothing} />) : <Crew seats={seats} onOpen={nothing} flag={<Flag at={state.race?.flag} />} />
}

const Flag = ({ at }: { at?: number }) => <span style={{ ...usePlace('flag'), position: 'absolute', font: '500 14px/18px var(--albert)', paddingTop: 7, textAlign: 'center' }}>⚑<br />{at}</span>

/** A stand-in for what A puts at the top right. */
function Corner({ flag }: { flag?: number }) {
  const { form } = usePlaces().places
  const [tools, at] = [usePlace('tools'), usePlace('flag')]
  const wide = tools && parseInt(`${tools.width}`) > 100
  return (
    <>
      {form === 'laptop' && at && <button type="button" style={{ ...at, position: 'absolute', border: 0, padding: 0, background: 'none', color: 'inherit', pointerEvents: 'auto', fontSize: 14 }} aria-label={`The flag goes up at ${flag} points`}>⚑ {flag}</button>}
      {tools && (
        <div data-place="tools" style={{ ...tools, position: 'absolute', display: 'flex', pointerEvents: 'auto' }}>
          {wide && <><IconButton icon="kind:tax" label="Everything that has happened so far" onClick={nothing} /><IconButton icon="help" label="Help" onClick={nothing} /><IconButton icon="play" label="Sound is muted. Turn it on" onClick={nothing} /></>}
          <IconButton icon="players" label="Settings" onClick={nothing} />
        </div>
      )}
    </>
  )
}
