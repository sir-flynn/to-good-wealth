import type { Screen } from '../camera/insets'
import { Doors } from './Doors'
import { PlaceSculptures } from './PlaceSculptures'
import { SpaceLabel } from './SpaceLabel'

/** What answers a hand or a landing, and so can be fetched just after the board. */
export function Extras({ screen }: { screen: Screen }) {
  return (
    <>
      {screen === 'game' && <Doors />}
      <SpaceLabel />
      <PlaceSculptures />
    </>
  )
}
