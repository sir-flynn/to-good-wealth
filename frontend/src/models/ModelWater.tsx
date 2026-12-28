import { useMemo } from 'react'
import { Drips } from '../environment/rainwater/Drips'
import { Splashes } from '../environment/rainwater/Splashes'
import { eavesOf } from './materials/eaves'
import { landingSpots } from './materials/landingSpots'
import type { Shelter } from './sculpt/shelter'

/** Rain leaping off a model and running over its edges. Finding where takes a while, so mount it only where it is drawn. */
export function ModelWater({ shelter, grain }: { shelter: Shelter | undefined; grain: number }) {
  const spots = useMemo(() => landingSpots(shelter), [shelter])
  const eaves = useMemo(() => eavesOf(shelter), [shelter])
  return (
    <>
      <Splashes spots={spots} size={0.1 / grain} wander={0} />
      <Drips eaves={eaves} />
    </>
  )
}
