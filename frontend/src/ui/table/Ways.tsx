import { useEffect, useRef, useState } from 'react'
import { audio } from '../../audio'
import type { Dream, Player } from '../../net/protocol'
import { recentre, useBoard } from '../../scene/store'
import { leaveTown, TOWN_BAR, useGuide, useRefusal, visitTown } from '../../scene/town/guide'
import { useAway } from '../../scene/world/away'
import { Icon } from '../common/Icon'
import text from '../common/text.module.css'
import { lookRound } from '../common/lookRound'
import { MOVE_PANEL, toMove } from '../turn/movePanel'
import { NoPicture } from '../world/NoPicture'
import { Mark } from './Slip'
import { fromTop, usePlaces } from './usePlaces'
import styles from './Ways.module.css'

const WHY = 'ways-why'
const BACK = 'Back to the board'

interface Props { players: Player[]; dreams: Dream[]; myId: string; /** How high the headlines are. */ news: number; /** Puts the card of an upright phone away. */ onFold?: () => void }

/** Where the camera is and where it can go: the board, the whole bay or one's own town. It always stands in the same place, whatever else comes to the table. */
export function Ways({ players, dreams, myId, news, onFold }: Props) {
  const wide = useBoard((board) => board.wide)
  const looking = useBoard((board) => board.looking)
  const dreamId = useBoard(({ viewing }) => viewing?.dreamId)
  const blind = useBoard(({ picture }) => picture === 'failed')
  const away = useAway(({ place }) => place !== null)
  const { at, hint, asked } = useGuide()
  const town = useTown(myId)
  const { places, width } = usePlaces()
  const [shown, show] = useState(false)
  const nav = useRef<HTMLElement>(null)
  const inTown = at !== null || hint
  const went = wide || looking || (at !== null && asked)
  const out = wide || looking || inTown
  useKeepsPlace(nav, went)
  useEffect(() => show(false), [out])
  useEffect(() => {
    if (!shown) return
    const close = ({ target }: Event) => { if (!nav.current?.contains(target as Node)) show(false) }
    addEventListener('pointerdown', close)
    return () => removeEventListener('pointerdown', close)
  }, [shown])

  const upright = places.form === 'upright'
  const box = places.at.ways
  const none = blind || away
  // a card that leaves nothing of the board is put away from here, as there is nothing to look at until then, with a picture or without
  const covered = upright && places.at.card && !places.at.fold && (none || !out) ? onFold : undefined
  if (none && !(covered && box)) return blind ? <NoPicture players={players} /> : null
  if (!box) return null
  const laptop = places.form === 'laptop'
  const press = (does: () => void) => () => { audio.play('ui-click'); show(false); does() }
  const toBoard = press(() => {
    if (!out) return recentre()
    if (inTown) leaveTown()
    lookRound(true)
  })
  const toBay = press(() => { if (inTown) leaveTown(); lookRound(false) })
  const host = at !== myId && players.find(({ id }) => id === at)
  const elsewhere = host ? `${host.name}'s town` : looking && !wide ? dreams.find(({ id }) => id === dreamId)?.name ?? 'The house' : null
  const why = elsewhere ? `In view: ${elsewhere}` : town?.why
  const loud = (out && !places.at.card) || undefined // or there would be two things to press before all others

  const others = (
    <>
      <button type="button" aria-current={wide || undefined} onClick={toBay}>Whole bay</button>
      {town && (
        <button type="button" aria-current={(at === myId || hint) || undefined} aria-disabled={town.closed || undefined} aria-describedby={town.why && !elsewhere ? WHY : undefined} onClick={() => { audio.play('ui-click'); show(!town.go()) /* what becomes of it is said here until they are there */ }}>
          {town.waits ? <span role="status">{town.words}</span> : town.words}
          {town.news && <Mark />}
        </button>
      )}
    </>
  )
  const told = shown || laptop
  const reason = why && <p id={WHY} role="status" className={told ? styles.why : text.hidden}>{why}</p>
  if (laptop) {
    return (
      <nav ref={nav} id={TOWN_BAR} className={styles.column} style={{ ...fromTop(box), height: undefined }} aria-label="Ways to look">
        <button type="button" data-ways="board" data-loud={loud} aria-current={!out || undefined} onClick={toBoard}>{out ? BACK : 'The board'}</button>
        {others}
        {reason}
      </nav>
    )
  }
  const open = !covered && (shown || (out && !places.at.card))
  const beside = upright && !news
  const top = upright ? box[1] + (news ? Math.max(box[3] - box[1], news) : 0) : places.at.strip ? places.at.strip[1] + 10 : box[3] + 4
  return (
    <nav ref={nav} id={TOWN_BAR} className={styles.small} aria-label="Ways to look" onKeyDown={({ key }) => { if (key === 'Escape' && shown) { show(false); nav.current?.querySelector('button')?.focus() } }}>
      <button
        type="button"
        data-ways="board"
        data-loud={covered ? undefined : loud}
        className={styles.turn}
        style={fromTop(box)}
        aria-label={covered ? 'See the board' : out ? BACK : `Look round${town?.news ? `. ${town.why ?? town.words}` : ''}`}
        aria-expanded={out || covered ? undefined : open}
        onClick={covered ? (event) => { audio.play('ui-panel-close'); event.currentTarget.blur(); covered() /* whose own button has the keyboard next */ } : out ? toBoard : () => { audio.play('ui-click'); show(!shown) }}
      >
        <Icon name={covered ? 'down' : out ? 'near' : 'wide'} size={18} weight={9} />
        {covered ? 'Board' : out ? 'Back' : 'Look'}
        {town?.news && !out && !covered && <Mark />}
      </button>
      {open && <div data-open className={styles.row} style={{ top, width: town ? 184 : 92, right: beside ? width - box[0] : upright ? width - box[2] : 12 }}>{others}{!elsewhere && reason}</div>}
      {!open && town && (town.waits || town.news) && <p role="status" className={text.hidden}>{town.why ?? town.words}</p>}
    </nav>
  )
}

interface Town { words: string; /** Whether they are on their way. */ go: () => boolean; /** Nobody can go just now. */ closed: boolean; /** In words. */ why: string | null; waits: boolean; news: boolean }

/** What the way to one's own town says and does, or nothing while there are no towns and none to come. */
function useTown(myId: string): Town | null {
  const { open, at, missed, toCome, wish, failed } = useGuide()
  const refused = useRefusal()
  if (!open && !toCome) return null
  /** Asked for before there were any. */
  const waits = !open && wish !== null
  /** They asked, and there are none to be had. */
  const without = !open && !waits && failed !== null
  const no = at === null && refused !== null
  const to = without ? failed : missed
  return {
    words: waits ? 'On its way' : without ? 'Try again' : missed ? 'See what has changed' : 'Your town',
    go: () => !no && !waits && visitTown(to?.playerId ?? myId, to?.block) && open,
    closed: no || waits, why: no ? refused : without ? 'The towns could not be fetched.' : null, waits, news: (missed !== null || without) && !waits,
  }
}

/** A keyboard that went somewhere with this, or with what has gone since, is on the way back. Once they are back it is on the move again. */
function useKeepsPlace(nav: { current: HTMLElement | null }, went: boolean) {
  useEffect(() => {
    if (!went) return
    const free = () => document.activeElement === document.body || nav.current?.contains(document.activeElement)
    const back = () => nav.current?.querySelector<HTMLElement>('[data-ways]')?.focus({ preventScroll: true })
    if (free()) back()
    return () => { setTimeout(() => { if (free()) { if (document.getElementById(MOVE_PANEL)) toMove(); else back() } }) }
  }, [went])
}
