import { useEffect, useMemo, useRef, useState } from 'react'
import { invitedRoom } from '../net/invite'
import { knownSessions } from '../net/session'
import { Button } from '../ui/common/Button'
import { HelpButton } from '../ui/help/HelpButton'
import { PaperCard } from '../ui/table/PaperCard'
import { placesFor } from '../ui/table/places'
import { fromFoot, PlacesContext } from '../ui/table/usePlaces'
import { wayOut } from './address'
import { closeReel, seatNotYetSought } from './door'
import { useFrame } from './frame'
import styles from './Reel.module.css'

/** The last card, which stands where any other would. */
export function Ending({ onAgain }: { onAgain: () => void }) {
  const [out] = useState(() => wayOut(invitedRoom(), seatNotYetSought() && knownSessions().length > 0))
  const { inner: { width, height } } = useFrame()
  const places = useMemo(() => placesFor(width, height, { dealt: true, story: true }), [width, height])
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => ref.current?.querySelector('h1')?.focus({ preventScroll: true }), [])
  return (
    <PlacesContext value={{ width, height, places }}>
      <div className={styles.last} data-form={places.form}>
        <div ref={ref} className={styles.ending} style={fromFoot(places.at.card!, height)}>
          <PaperCard
            form="offer" title="Now try it with your own bad decisions."
            words="Free. Two to six players, or just you and some bots. Works on a phone."
            answers={
              <div className={styles.ways}>
                <Button primary className={styles.out} cue="ui-confirm" onClick={() => closeReel(true)}>{out}</Button>
                <Button onClick={onAgain}>Watch again</Button>
                <HelpButton className="button" />
              </div>
            }
          />
        </div>
      </div>
    </PlacesContext>
  )
}
