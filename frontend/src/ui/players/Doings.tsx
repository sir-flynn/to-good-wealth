import type { GameState, Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { inCourt } from '../court/inCourt'
import { SendGift } from '../gifts/SendGift'
import { useOpenPanel } from '../panels'
import { VisitTown } from '../towns/VisitTown'
import styles from './Doings.module.css'

/** What can be done from a place card: a present and a visit or, from one's own, what people make of this player. */
export function Doings({ state, me, id, onVisit }: { state: GameState; me: Player; id: string; /** The camera has gone to their town, so whatever is in front of it should go. */ onVisit: () => void }) {
  const open = useOpenPanel()
  const player = state.players.find((each) => each.id === id)
  if (!player) return null
  const mine = id === me.id
  return (
    <div className={styles.doings}>
      {!mine && <SendGift state={state} me={me} to={player} />}
      {mine && me.fame && <Button aria-haspopup="dialog" onClick={() => open('plate')}>Your reputation</Button>}
      {mine && Boolean(me.relying?.length) && <Button aria-haspopup="dialog" onClick={() => open('counting')}>Who counts on you</Button>}
      {mine && inCourt(state, me) && <Button aria-haspopup="dialog" onClick={() => open('court')}>In court</Button>}
      <VisitTown player={player} mine={mine} onVisit={onVisit} />
    </div>
  )
}
