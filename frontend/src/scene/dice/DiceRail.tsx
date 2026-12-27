import { useEffect, useMemo } from 'react'
import type { BufferGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { useQuality } from '../../settings/quality'
import { bronzeFor } from '../board/bronze'
import { DICE_DECK } from '../layout'

const THICK = 0.045
const HEIGHT = 0.055

function buildRail(): BufferGeometry {
  const { width, depth } = DICE_DECK
  const bars = [-1, 1].flatMap(s => [
    new RoundedBoxGeometry(width, HEIGHT, THICK, 1, 0.01).translate(0, 0, (s * (depth - THICK)) / 2),
    new RoundedBoxGeometry(THICK, HEIGHT, depth - 2 * THICK, 1, 0.01).translate((s * (width - THICK)) / 2, 0, 0),
  ])
  const rail = mergeGeometries(bars).translate(0, HEIGHT / 2, 0)
  bars.forEach(bar => bar.dispose())
  return rail
}

/** A low bronze lip round the dice deck, so it is plain why the dice never roll into the water. */
export function DiceRail() {
  const { surface } = useQuality()
  const rail = useMemo(buildRail, [])
  useEffect(() => () => rail.dispose(), [rail])
  return (
    <mesh geometry={rail} material={bronzeFor(surface)} position={[DICE_DECK.x, DICE_DECK.top, DICE_DECK.z]} castShadow receiveShadow />
  )
}
