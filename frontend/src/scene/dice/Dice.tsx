import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, MeshPhysicalMaterial, MeshStandardMaterial } from 'three'
import { wetPiece } from '../../environment/rainwater/wetProp'
import { wetten } from '../../environment/rainwater/wetten'
import { useGame } from '../../net/store'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { DICE_DECK } from '../layout'
import { useMoving } from '../pace/useMoving'
import { DICE_MS } from '../timing'
import { buildDie } from './dieGeometry'
import { dicePose } from './dicePose'
import { DiceRail } from './DiceRail'

/** The last throw, tumbling onto the deck beside the globe and resting on the values the server sent. */
export function Dice() {
  const roll = useGame(s => s.state?.lastRoll ?? null)
  const group = useRef<Group>(null)
  const geometry = useMemo(buildDie, [])
  const { surface } = useQuality()
  const material = useMemo(() => wetten(surface === 'finest'
    ? new MeshPhysicalMaterial({ vertexColors: true, roughness: 0.42, clearcoat: 0.7, clearcoatRoughness: 0.12 })
    : new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 }), wetPiece), [surface])
  useEffect(() => () => geometry.dispose(), [geometry])
  useEffect(() => () => material.dispose(), [material])

  const seq = roll?.seq ?? 0
  // the throw on the table when the page opens has already landed
  const thrown = useRef({ seq, elapsed: DICE_MS })
  const tell = useMoving('dice')

  useFrame((_, delta) => {
    if (!group.current || !roll) return
    const now = thrown.current
    if (now.seq !== seq) thrown.current = { seq, elapsed: useSettings.getState().reducedMotion ? DICE_MS : 0 }
    else now.elapsed = Math.min(DICE_MS, now.elapsed + Math.min(delta, 0.1) * 1000)
    const t = thrown.current.elapsed / DICE_MS
    tell(t < 1)
    group.current.children.forEach((die, i) => {
      dicePose(seq, i, roll.dice.length, roll.dice[i], t, die.position, die.quaternion)
    })
  })

  return (
    <>
      <DiceRail />
      <group ref={group} position={[DICE_DECK.x, DICE_DECK.top, DICE_DECK.z]}>
        {roll?.dice.map((_, i) => <mesh key={i} geometry={geometry} material={material} castShadow receiveShadow />)}
      </group>
    </>
  )
}
