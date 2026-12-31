import { type CSSProperties, useEffect, useState } from 'react'
import { useMyMove } from '../../net/store'
import { Button } from '../../ui/common/Button'
import { Dialog } from '../../ui/common/Dialog'
import text from '../../ui/common/text.module.css'
import type { Destination, Stage } from '../../world'
import { Credits } from '../../world/credits/Credits'
import type { Credit } from '../../world/maps/catalogue'
import { useBoard } from '../store'
import type { Way } from './allowed'
import { choose, useAway } from './away'
import { goHome } from './setOff'
import { type Still, STILLS } from './stills'
import { show, useJourneys, useShortStay } from './useJourneys'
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

/** What the page says about the world beyond the board: where one can go, how to come home, and whose maps are seen. */
export function WorldPanels({ playing }: { playing: boolean }) {
  const { choosing, place, stage, waiting, problem, still } = useAway()
  const way = useWay()
  const door = useDoor()
  const needed = useNeeded()
  const offer = useJourneys(way)
  useEffect(() => { if (needed) useAway.setState({ still: null }) }, [needed])
  if (place) return <AwayBar place={place} stage={stage} waiting={waiting} />
  return (
    <>
      {door && playing && <button type="button" className={styles.door} onClick={() => choose(true)}>Look round the world</button>}
      {problem && !choosing && <p role="status" className={styles.problem}>{problem} <Button onClick={() => choose(false)}>Close</Button></p>}
      {offer && !choosing && !still && !needed && (
        <Button className={styles.offer} data-over={!playing || undefined} onClick={() => show(way, offer.id)}>{offer.again ? 'See your dream once more' : `See where ${offer.name} is`}</Button>
      )}
      {still && <StillPicture still={still} />}
      {choosing && <LookRound way={way} needed={needed} />}
    </>
  )
}

function LookRound({ way, needed }: { way: Way; needed: boolean }) {
  const { destinations, globe } = useAway()
  const places = way === 'still' ? STILLS : destinations
  return (
    <Dialog title="Look round the world" onClose={() => choose(false)}>
      {way === 'ask' ? <Slowly /> : <p className={text.body}>{way === 'still' ? 'Pictures of the places, since nothing is to move or to be fetched here.' : 'Only you leave the table. Your seat is kept, and you are brought back if the others need you.'}</p>}
      {needed && <p role="status" className={text.note}>The table is waiting for you, so answer that first.</p>}
      <ul className={styles.places}>
        {places.map((place) => (
          <li key={place.id} className={styles.place}>
            <h3>{place.name}</h3>
            <p className={text.body}>{place.where}</p>
            {wordsAt(place).map(words => <p key={words} className={text.quiet}>{words}</p>)}
            <Button primary cue="ui-confirm" aria-disabled={needed} onClick={() => show(way, place.id)}>{way === 'still' ? 'See the picture' : 'Fly there'}</Button>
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

function StillPicture({ still }: { still: Still }) {
  const { name, where, address } = still
  const covered = useBoard(s => s.covered)
  return (
    <aside className={styles.still} style={{ '--covered': `${covered ?? 0}px` } as CSSProperties} aria-label={`A picture of ${name}`}>
      <img src={address} alt={`${name} at dusk, with its windows lit`} width={1280} height={720} />
      <div className={styles.beside}>
        <p className={styles.words}>
          <strong>{name}</strong>
          <span>{where}</span>
          {wordsAt(still).map(words => <span key={words}>{words}</span>)}
        </p>
        <Button onClick={() => useAway.setState({ still: null, itself: false })}>Close the picture</Button>
      </div>
    </aside>
  )
}

function AwayBar({ place, stage, waiting }: { place: Destination; stage: Stage | null; waiting: boolean }) {
  const { name, where } = place
  const mine = useMyMove()
  const [reading, setReading] = useState(false)
  const there = stage === 'there'
  const leaving = stage === 'home' || stage === 'over'
  useShortStay(there, leaving, reading)
  return (
    <aside className={styles.away} aria-label="Away from the board">
      <div className={styles.bar}>
        <p role="status" className={styles.words}>
          <strong>{said(name, stage, waiting)}</strong>
          {there && <span>{where}. {HAND}</span>}
          {mine && <span className={text.note}>It is your turn at the table.</span>}
        </p>
        {!leaving && <Button primary={there} onClick={() => goHome()}>Back to the board</Button>}
        {mine && !leaving && <Button onClick={() => goHome(true)}>Take your turn</Button>}
      </div>
      <WhoseMaps credits={place.credits} words={there ? wordsAt(place) : []} onRead={() => setReading(true)} />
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
