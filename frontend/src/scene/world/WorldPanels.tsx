import { type CSSProperties, type ReactNode, useEffect, useRef } from 'react'
import { useMe, useMyMove } from '../../net/store'
import { Button } from '../../ui/common/Button'
import { Notices } from '../../ui/common/Notices'
import text from '../../ui/common/text.module.css'
import { Opened } from '../../ui/table/Opened'
import { Part } from '../../ui/table/Pages'
import type { Box } from '../../ui/table/places'
import type { Laid } from '../../ui/table/usePlaces'
import { type Layout, useLayout } from '../../ui/useLayout'
import { Credits } from '../../world/credits/Credits'
import type { Destination, Stage } from '../../world'
import type { Insets } from '../camera/framing'
import { useBoard } from '../store'
import { useGuide } from '../town/guide'
import type { Way } from './allowed'
import { type Away, choose, stayHere, useAway, wishFor } from './away'
import { Credits as PlaceCredits } from './Credits'
import { Fly } from './Fly'
import { useFocusBack, WAY_IN } from './focus'
import { inOrder } from './order'
import { SeeWhere } from './SeeWhere'
import { goHome } from './setOff'
import { type Still, STILLS } from './stills'
import { type Offer, show, useJourneys, useShortStay } from './useJourneys'
import { useNeeded } from './useNeeded'
import { useDoor, useWay } from './useWay'
import { mapsBy } from './mapsBy'
import { wordsAt } from './words'
import styles from './WorldPanels.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'
const FINGERS = 'Drag to look round. Pinch to come closer.'
const said = (name: string, stage: Stage | null) => {
  if (stage === 'turning') return `Setting off for ${name}`
  if (stage === 'out') return `Flying to ${name}`
  if (stage === 'home' || stage === 'over') return 'Flying home to your game'
  return name
}

const GAP = 8
/** How much of an upright phone's board there has to be, with the line of small buttons at its foot. */
const LEAST = { offer: 108, notice: 136 }

/** The ways to look at the top right of an upright phone, as wide and as high. */
const WAYS = 44
/** And at the left of a laptop. */
const COLUMN = 94

/** No room for words with a button beside them. */
const NARROW = 240

/**
 * Where something is offered over the board of a game: at the left of the line of small buttons at its foot, or on an upright phone at its top.
 * Nothing where a card has all of the board, and nowhere in particular where there is no table.
 */
function besideBoard(cover: Insets | null, layout: Layout, least = LEAST.offer): CSSProperties | null | undefined {
  if (!cover) return undefined
  const { top, right, bottom, left } = cover
  const margin = layout === 'landscape' ? 12 : layout === 'laptop' && innerWidth >= 1024 ? 32 : 16
  const beside = { left: left + margin, maxWidth: Math.min(layout === 'landscape' ? 296 : 440, innerWidth - left - right - margin - 12) }
  if (layout !== 'portrait') return least === LEAST.notice && beside.maxWidth < NARROW ? null : { ...beside, bottom: bottom + GAP }
  return innerHeight - top - bottom < least ? null : { ...beside, maxWidth: beside.maxWidth - WAYS, top: top + GAP }
}

const invited = ({ name, dream, again }: Offer) => (dream ? `See your dream${again ? ' once more' : ''}` : `See where ${name} is`)

/** What the page says about the world beyond the board: where one can go, how to come home, and whose maps they are. */
export function WorldPanels({ playing, lobby }: { playing: boolean; /** Before a game, when the choice of a dream has the way to it. */ lobby?: boolean }) {
  const away = useAway()
  const way = useWay()
  const door = useDoor()
  useNeeded()
  const offer = useJourneys(way)
  useFocusBack(away.place !== null || away.still !== null)
  useEffect(() => { if (away.needed) useAway.setState({ still: null }) }, [away.needed])
  useEffect(() => () => useAway.setState({ still: null }), [playing]) // it belongs to the game it was shown in, and not to the results
  return <Panels {...away} playing={playing} lobby={lobby} way={way} door={door} offer={offer} />
}

interface PanelsProps extends Pick<Away, 'destinations' | 'globe' | 'choosing' | 'getting' | 'ready' | 'place' | 'stage' | 'problem' | 'still' | 'needed'> {
  playing: boolean
  lobby?: boolean
  way: Way
  /** There is something behind the globe for whoever presses it. */
  door: boolean
  offer: Offer | null
}

export function Panels({ destinations, globe, choosing, getting, ready, place, stage, problem, still, playing, lobby, way, door, needed, offer }: PanelsProps) {
  const viewed = useBoard(({ viewing }) => viewing?.dreamId)
  const atTown = useGuide(({ at, hint }) => at !== null || hint)
  const wide = useBoard((board) => board.wide)
  const layout = useLayout()
  const cover = useBoard((board) => board.cover)
  const at = besideBoard(cover, layout)
  const notice = { at: lobby ? undefined : besideBoard(cover, layout, LEAST.notice), lobby }
  if (place) return <AwayBar place={place} stage={stage} lobby={lobby} />
  const looksAt = viewed && !offer?.again && destinations.some(({ id }) => id === viewed) ? viewed : null
  const offered = !lobby && !choosing && !still && !needed && !problem && !getting && !atTown && !wide && (looksAt || offer)
  return (
    <>
      {door && playing && !still && <button type="button" className={`button ${styles.door}`} data-on="paper" data-shown={(wide && layout !== 'laptop' && !getting && !problem && at) || undefined} style={at && wide && typeof at.top === 'number' ? { ...at, top: at.top + WAYS } : at ?? undefined} {...{ [WAY_IN]: 'door' }} onClick={() => choose(true)}>Look round the world</button>}
      {getting && <Notice {...notice} action={<Button onClick={stayHere}>Stay here</Button>}>{ready === getting.id ? `${getting.name} is ready. You set off when nothing here needs you.` : `Getting ${getting.name} ready. ${lobby ? 'Go on choosing' : 'Play on'} meanwhile.`}</Notice>}
      {problem && !choosing && <Notice {...notice} action={<Button onClick={() => choose(false)}>Close</Button>}>{problem}</Notice>}
      {offered && at !== null && (
        <div className={styles.offer} data-on="paper" data-over={!playing || undefined} style={at}>
          {looksAt ? <SeeWhere placeId={looksAt} /> : offer && <Fly {...{ [WAY_IN]: 'offer' }} does={way === 'still' ? 'See a picture' : undefined} words={invited(offer)} onClick={() => show(way, offer.id)} />}
        </div>
      )}
      {way === 'still' && <p role="status" className={text.hidden}>{still && `Here is a picture of ${still.name}.`}</p>}
      {still && <StillPicture still={still} />}
      {choosing && <LookRound destinations={destinations} globe={globe} way={way} needed={needed} />}
    </>
  )
}

interface NoticeProps { at: ReturnType<typeof besideBoard>; lobby?: boolean; action: ReactNode; children: ReactNode }

/** What becomes of a journey that was asked for. It is only read out where a card has all of the board. */
function Notice({ at, lobby, action, children }: NoticeProps) {
  if (at === null) return <p role="status" className={text.hidden}>{children}</p>
  return <div role="status" className={styles.notice} data-on="paper" data-lobby={lobby || undefined} style={at}><p>{children}</p>{action}</div>
}

/** A question alone does not fill a sheet. */
const smaller = ({ places: { form, sheet: [left, top] } }: Laid): Box | undefined => (form === 'laptop' ? [left, top, left + 620, top + 260] : undefined)

function LookRound({ destinations, globe, way, needed }: Pick<PanelsProps, 'destinations' | 'globe' | 'way' | 'needed'>) {
  const mine = useMe()?.dreamId
  const places = inOrder<Destination | Still>(way === 'still' ? STILLS : destinations, mine)
  return (
    <Opened title="Look round the world" at={places.length || globe.length ? undefined : smaller} onClose={() => choose(false)}>
      {way === 'ask' ? <Slowly /> : <p className={text.body}>{way === 'still' ? 'Pictures of the places, since nothing is to move or to be fetched here.' : 'Only you leave the table. Your seat is kept, and you are brought back if the others need you.'}</p>}
      {needed && <p role="status" className={text.note}>{needed === 'table' ? 'The table is waiting for you, so answer that first.' : 'The connection is lost, so this has to wait until it is back.'}</p>}
      <ul className={styles.places}>
        {places.map((place) => (
          <li key={place.id} className={styles.place}>
            <div className={styles.about}>
              <h3>{place.name}</h3>
              <p className={text.body}>{place.where}{place.id === mine && '. Your dream'}</p>
              {wordsAt(place).map(words => <p key={words} className={text.quiet}>{words}</p>)}
              {'told' in place && 'credits' in place && <PlaceCredits {...place} />}
            </div>
            <Button cue="ui-confirm" aria-disabled={needed !== null} aria-label={way === 'still' ? `See the picture of ${place.name}` : `Fly there, to ${place.name}`} onClick={() => show(way, place.id)}>{way === 'still' ? 'See the picture' : 'Fly there'}</Button>
          </li>
        ))}
      </ul>
      {globe.length > 0 && <Part title="The globe on the board"><div className={styles.sources}><Credits credits={globe} extracts={[]} /></div></Part>}
    </Opened>
  )
}

/** Without a graphics card it may be slow, so nothing is fetched until they say so. */
function Slowly() {
  const slowly = useAway(s => s.slowly)
  if (slowly) return null
  return (
    <>
      <p className={text.body}>This device has no graphics card to draw with, so flying to a real place may be slow here. The maps are fetched only if you want them.</p>
      <Button className={styles.slowly} onClick={() => { useAway.setState({ slowly: true, choosing: false }) }}>Fetch them all the same</Button>
    </>
  )
}

const close = () => useAway.setState({ still: null, itself: false })

/** What a postcard needs of the board, and the line of small buttons at its foot, which stays in reach. */
const POSTCARD = { width: 300, height: 260, foot: 52 }

/** A postcard over the board, beside which the game goes on. Where the board has no room for one, it is opened as everything else is. */
function StillPicture({ still }: { still: Still }) {
  const { name, where, address } = still
  const cover = useBoard(s => s.cover)
  const layout = useLayout()
  // beside the ways to look on a laptop, and under them on an upright phone
  const at = cover && { top: cover.top + (layout === 'portrait' ? WAYS : 0), right: cover.right, bottom: cover.bottom + POSTCARD.foot, left: cover.left + (layout === 'laptop' ? COLUMN : 0) }
  const fits = !at || (innerWidth - at.left - at.right >= POSTCARD.width && innerHeight - at.top - at.bottom >= POSTCARD.height)
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || document.querySelector('dialog[open]')) return
      event.preventDefault()
      close()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  const picture = <img src={address} alt={`${name} at dusk, with its windows lit`} width={1280} height={720} />
  const words = (
    <p className={styles.words}>
      {fits && <strong>{name}</strong>}
      <span>{where}</span>
      {wordsAt(still).map(words => <span key={words}>{words}</span>)}
    </p>
  )
  if (!fits) return <Opened title={name} closes="Close the picture" onClose={close}><div className={styles.opened}>{picture}{words}</div></Opened>
  return (
    <aside className={styles.still} style={at ?? undefined} aria-label={`A picture of ${name}`}>
      <div className={styles.postcard} data-on="paper">
        {picture}
        <div className={styles.beside}>{words}<Button onClick={close}>Close the picture</Button></div>
      </div>
    </aside>
  )
}

/** Puts the keyboard on the way home, as the panels it was on have gone. Not on a journey that began by itself, which would stay for it. */
function useKeyboardHere() {
  const button = useRef<HTMLButtonElement>(null)
  useEffect(() => { if (!useAway.getState().itself) button.current?.focus({ preventScroll: true }) }, [])
  return button
}

/** All that stands over the picture. Whose maps are in it is said in a few words here, and in full in the list of places and in the settings. */
function AwayBar({ place, stage, lobby }: { place: Destination; stage: Stage | null; lobby?: boolean }) {
  const { name, where, credits } = place
  const maps = mapsBy(credits)
  const mine = useMyMove()
  const itself = useAway(s => s.itself)
  const layout = useLayout()
  const button = useKeyboardHere()
  const there = stage === 'there'
  const leaving = stage === 'home' || stage === 'over'
  useShortStay(there, leaving)
  return (
    <aside className={styles.away} aria-label="Away from the board">
      <div className={styles.notices}><Notices /></div>
      <div className={styles.bar} data-on="paper">
        <p role="status" className={styles.words}>
          <strong>{said(name, stage)}{mine && '. It is your turn at the table.'}</strong>
          {there && <span>{where}. {layout === 'laptop' ? HAND : FINGERS}</span>}
          {stage === 'out' && <span>{itself ? 'Press the picture to go back to the board.' : 'Press the picture to be there at once.'}</span>}
        </p>
        {maps && <p className={styles.maps}>{maps}</p>}
        <Button
          ref={button}
          primary={!leaving && !mine}
          // the second half of a double click on the way home is not a wish to miss it
          onClick={({ detail }) => { if (!leaving) goHome(); else if (detail < 2) wishFor('arrive') }}
        >
          {`${leaving ? 'Skip' : 'Back'} to the ${lobby ? 'lobby' : 'board'}`}
        </Button>
        {mine && !leaving && <Button primary onClick={() => goHome(true)}>Take your turn</Button>}
      </div>
    </aside>
  )
}
