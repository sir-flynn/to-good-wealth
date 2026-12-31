import { type CSSProperties, useEffect, useState } from 'react'
import { useMe, useMyMove } from '../../net/store'
import { Button } from '../../ui/common/Button'
import { Dialog } from '../../ui/common/Dialog'
import { Notices } from '../../ui/common/Notices'
import text from '../../ui/common/text.module.css'
import { Credits } from '../../world/credits/Credits'
import type { Destination, Stage } from '../../world'
import type { Credit } from '../../world/maps/catalogue'
import { useBoard } from '../store'
import { useGuide } from '../town/guide'
import type { Way } from './allowed'
import { type Away, choose, useAway } from './away'
import { useFocusBack, WAY_IN } from './focus'
import { inOrder } from './order'
import { SeeWhere } from './SeeWhere'
import { goHome } from './setOff'
import { type Still, STILLS } from './stills'
import { type Offer, show, useJourneys, useShortStay } from './useJourneys'
import { useNeeded } from './useNeeded'
import { useDoor, useWay } from './useWay'
import { wordsAt } from './words'
import styles from './WorldPanels.module.css'

const HAND = 'Drag to look round, and scroll or pinch to come closer.'
const said = (name: string, stage: Stage | null, waiting: boolean) => {
  if (stage === 'turning') return waiting ? `Finding ${name} on the map` : `Setting off for ${name}`
  if (stage === 'out') return `Flying to ${name}`
  if (stage === 'home' || stage === 'over') return 'Flying home to your game'
  return name
}

const invited = ({ name, dream, again }: Offer) => (dream ? `See your dream${again ? ' once more' : ''}` : `See where ${name} is`)

/** What the page says about the world beyond the board: where one can go, how to come home, and whose maps are seen. */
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

interface PanelsProps extends Pick<Away, 'destinations' | 'globe' | 'choosing' | 'place' | 'stage' | 'waiting' | 'problem' | 'still' | 'needed'> {
  playing: boolean
  lobby?: boolean
  way: Way
  /** There is something behind the globe for whoever presses it. */
  door: boolean
  offer: Offer | null
}

export function Panels({ destinations, globe, choosing, place, stage, waiting, problem, still, playing, lobby, way, door, needed, offer }: PanelsProps) {
  const viewed = useBoard(({ viewing }) => viewing?.dreamId)
  const atTown = useGuide(({ at, hint }) => at !== null || hint)
  if (place) return <AwayBar place={place} stage={stage} waiting={waiting} lobby={lobby} />
  return (
    <>
      {door && playing && <button type="button" className={styles.door} {...{ [WAY_IN]: 'door' }} onClick={() => choose(true)}>Look round the world</button>}
      {problem && !choosing && <p role="status" className={styles.problem}>{problem} <Button onClick={() => choose(false)}>Close</Button></p>}
      {!lobby && !choosing && !still && !needed && !problem && !atTown && (viewed && !offer?.again && destinations.some(({ id }) => id === viewed) ? (
        <SeeWhere placeId={viewed} className={styles.offer} over={!playing} />
      ) : offer && (
        <Button className={styles.offer} data-over={!playing || undefined} {...{ [WAY_IN]: 'offer' }} onClick={() => show(way, offer.id)}>{invited(offer)}</Button>
      ))}
      {way === 'still' && <p role="status" className={text.hidden}>{still && `Here is a picture of ${still.name}.`}</p>}
      {still && <StillPicture still={still} />}
      {choosing && <LookRound destinations={destinations} globe={globe} way={way} needed={needed} />}
    </>
  )
}

function LookRound({ destinations, globe, way, needed }: Pick<PanelsProps, 'destinations' | 'globe' | 'way' | 'needed'>) {
  const mine = useMe()?.dreamId
  const places = inOrder<Destination | Still>(way === 'still' ? STILLS : destinations, mine)
  return (
    <Dialog title="Look round the world" onClose={() => choose(false)}>
      {way === 'ask' ? <Slowly /> : <p className={text.body}>{way === 'still' ? 'Pictures of the places, since nothing is to move or to be fetched here.' : 'Only you leave the table. Your seat is kept, and you are brought back if the others need you.'}</p>}
      {needed && <p role="status" className={text.note}>{needed === 'table' ? 'The table is waiting for you, so answer that first.' : 'The connection is lost, so this has to wait until it is back.'}</p>}
      <ul className={styles.places}>
        {places.map((place) => (
          <li key={place.id} className={styles.place}>
            <div className={styles.about}>
              <h3>{place.name}</h3>
              <p className={text.body}>{place.where}{place.id === mine && '. Your dream'}</p>
              {wordsAt(place).map(words => <p key={words} className={text.quiet}>{words}</p>)}
            </div>
            <Button primary={place.id === mine || places.length === 1} cue="ui-confirm" aria-disabled={needed !== null} aria-label={way === 'still' ? `See the picture of ${place.name}` : `Fly there, to ${place.name}`} onClick={() => show(way, place.id)}>{way === 'still' ? 'See the picture' : 'Fly there'}</Button>
          </li>
        ))}
      </ul>
      {globe.length > 0 && <section className={styles.globe}><h3>The globe on the board</h3><Credits credits={globe} extracts={[]} /></section>}
    </Dialog>
  )
}

/** Without a graphics card it may be slow, so nothing is fetched until they say so. */
function Slowly() {
  const slowly = useAway(s => s.slowly)
  if (slowly) return null
  return (
    <>
      <p className={text.body}>This device has no graphics card to draw with, so flying to a real place may be slow here. The maps are fetched only if you want them.</p>
      <Button primary className={styles.slowly} onClick={() => { useAway.setState({ slowly: true, choosing: false }) }}>Fetch them all the same</Button>
    </>
  )
}

const close = () => useAway.setState({ still: null, itself: false })

function StillPicture({ still }: { still: Still }) {
  const { name, where, address } = still
  const covered = useBoard(s => s.covered)
  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || document.querySelector('dialog[open]')) return
      event.preventDefault()
      close()
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  return (
    <aside className={styles.still} style={{ '--covered': `${covered ?? 0}px` } as CSSProperties} aria-label={`A picture of ${name}`}>
      <img src={address} alt={`${name} at dusk, with its windows lit`} width={1280} height={720} />
      <div className={styles.beside}>
        <p className={styles.words}>
          <strong>{name}</strong>
          <span>{where}</span>
          {wordsAt(still).map(words => <span key={words}>{words}</span>)}
        </p>
        <Button onClick={close}>Close the picture</Button>
      </div>
    </aside>
  )
}

function AwayBar({ place, stage, waiting, lobby }: { lobby?: boolean; place: Destination; stage: Stage | null; waiting: boolean }) {
  const { name, where } = place
  const mine = useMyMove()
  const [reading, setReading] = useState(false)
  const there = stage === 'there'
  const leaving = stage === 'home' || stage === 'over'
  useShortStay(there, leaving)
  return (
    <aside className={styles.away} aria-label="Away from the board">
      <div className={styles.notices}><Notices /></div>
      <div className={styles.bar}>
        <p role="status" className={styles.words}>
          <strong>{said(name, stage, waiting)}</strong>
          {there && <span>{where}. {HAND}</span>}
          {mine && <span className={text.note}>It is your turn at the table.</span>}
        </p>
        {!leaving && <Button primary={there} onClick={() => goHome()}>{lobby ? 'Back to the lobby' : 'Back to the board'}</Button>}
        {mine && !leaving && <Button onClick={() => goHome(true)}>Take your turn</Button>}
      </div>
      <WhoseMaps credits={place.credits} words={stage === null || stage === 'turning' ? [] : wordsAt(place)} onRead={() => setReading(true)} />
      {reading && (
        <Dialog title="Whose maps these are" onClose={() => setReading(false)}>
          {wordsAt(place).map(words => <p key={words} className={text.body}>{words}</p>)}
          <div className={styles.whose}><Credits credits={place.credits} extracts={place.extracts} /></div>
        </Dialog>
      )}
    </aside>
  )
}

/** Everybody whose maps are in the picture, in their own words, for as long as they are. The links are in the full list. */
function WhoseMaps({ credits, words, onRead }: { credits: Credit[]; words: string[]; onRead(): void }) {
  return (
    <div className={styles.credits}>
      {words.map(each => <p key={each}>{each}</p>)}
      <p tabIndex={0} role="region" aria-label="Whose maps these are">{credits.toReversed().map(({ wording }) => wording.replace(/[^.]$/, '$&.')).join(' ')}</p>
      <button type="button" onClick={onRead}>All credits and licences</button>
    </div>
  )
}
