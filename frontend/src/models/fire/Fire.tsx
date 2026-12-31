import { useFrame } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { type Group, type IUniform, MathUtils } from 'three'
import { type Preset, useQuality } from '../../settings/quality'
import type { SculptureId } from '../dreams/load/loadDream'
import type { ModelGeometry } from '../sculpt/model'
import { FIRE_LINES, type FireLine } from './fireLines'
import { createFirelightMaterial } from './firelightMaterial'
import { createFlameMaterial } from './flameMaterial'
import { createSparkGeometry, createSparkMaterial } from './sparks'
import { usePrepared } from './usePrepared'

/** How many points along the line light the sculpture, and how many sparks rise from it. The two simpler levels have neither. */
const EXTRAS: Record<Preset['fire'], { lamps: number; sparks: number }> = {
  glow: { lamps: 0, sparks: 0 }, sheets: { lamps: 0, sparks: 0 }, lively: { lamps: 3, sparks: 16 }, deep: { lamps: 9, sparks: 44 },
}
/** Below this it is out, and costs nothing. */
const OUT = 0.01

interface FireProps {
  sculpture: SculptureId | null | undefined
  geometry: ModelGeometry
  /** 0 to 1, as for the lamps of the sculpture. */
  lamps: number
}

/** The open fire of a sculpture, if it has one. Goes beside it, in the same place and at the same scale. */
export function Fire({ sculpture, geometry, lamps }: FireProps) {
  const line = sculpture && FIRE_LINES[sculpture]
  return line ? <Flames line={line} geometry={geometry} lamps={lamps} /> : null
}

function createFire(fire: Preset['fire'], line: FireLine, lights: boolean) {
  const burn: IUniform<number> = { value: 0 }
  const { lamps, sparks } = EXTRAS[fire]
  return {
    burn,
    flames: createFlameMaterial(fire, line, burn),
    light: lights && lamps > 0 ? createFirelightMaterial(lamps, line, burn) : null,
    sparks: sparks > 0 ? { geometry: createSparkGeometry(sparks, line), material: createSparkMaterial(line, burn) } : null,
  }
}

/** One fire. Without a sculpture to light it is only its flames and sparks, for a place that knows its firelight already. */
export function Flames({ line, geometry, lamps }: { line: FireLine; geometry?: ModelGeometry; lamps: number }) {
  const { fire } = useQuality()
  const group = useRef<Group>(null)
  const made = useMemo(() => createFire(fire, line, Boolean(geometry)), [fire, line, geometry])
  const ready = usePrepared(group, made)
  useEffect(() => () => {
    made.flames.dispose()
    made.light?.dispose()
    made.sparks?.geometry.dispose()
    made.sparks?.material.dispose()
  }, [made])
  useFrame((_, delta) => {
    made.burn.value = MathUtils.damp(made.burn.value, ready.current ? lamps : 0, 3, delta)
    if (group.current) group.current.visible = made.burn.value > OUT
  })
  const { at: [x, y, z], length, height, depth } = line
  return (
    <group ref={group} visible={false}>
      {made.light && geometry && <mesh geometry={geometry.solid} material={made.light} renderOrder={-1} dispose={null} />}
      {/* after the glass of the house, which is behind them from every side they are seen from */}
      <mesh material={made.flames} position={[x, y + height / 2, z]} renderOrder={1}>
        <boxGeometry args={[length, height, depth]} />
      </mesh>
      {made.sparks && <mesh geometry={made.sparks.geometry} material={made.sparks.material} position={[x, y, z]} renderOrder={2} />}
    </group>
  )
}
