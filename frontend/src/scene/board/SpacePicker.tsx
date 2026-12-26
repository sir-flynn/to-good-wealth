import type { ThreeEvent } from '@react-three/fiber'
import type { Ring } from '../../net/protocol'
import { RINGS, tileAt } from '../layout'
import { hover, tap, unhover } from '../store'
import { RING_NAMES } from './geometry'

const DRAG_PX = 8

/** Finds the space under the pointer with arithmetic on two flat sheets instead of testing the paving itself. */
export function SpacePicker() {
  return RING_NAMES.map(ring => <Sheet key={ring} ring={ring} />)
}

function Sheet({ ring }: { ring: Ring }) {
  const { across, deep, pitch, top } = RINGS[ring]

  const spotUnder = (event: ThreeEvent<PointerEvent | MouseEvent>) => {
    const pos = tileAt(ring, event.point.x, event.point.z)
    if (pos === null) return null
    event.stopPropagation()
    return { ring, pos }
  }

  const point = (event: ThreeEvent<PointerEvent>) => {
    if (event.pointerType !== 'mouse') return
    const spot = spotUnder(event)
    if (spot) hover(spot)
    else unhover(ring)
  }

  const press = (event: ThreeEvent<MouseEvent>) => {
    const spot = event.delta < DRAG_PX && spotUnder(event)
    if (spot) tap(spot)
  }

  return (
    <mesh
      visible={false}
      position={[0, top, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      onPointerMove={point}
      onPointerOut={() => unhover(ring)}
      onClick={press}
    >
      <planeGeometry args={[across * pitch, deep * pitch]} />
    </mesh>
  )
}
