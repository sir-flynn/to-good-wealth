import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useState } from 'react'
import { Mesh } from 'three'
import { look, uniforms } from '../../environment/atmosphere'
import { useGame } from '../../net/store'
import { shapeOf } from '../../pieces/shape'
import { type Preset, useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { director } from '../camera/director'
import { compileFor, elsewhere } from '../compile'
import { finishes } from '../effects/composeFinish'
import { TOWN_PLACES, TOWN_SCALE } from '../layout'
import { holdJudgement } from '../pace/FrameTimes'
import { useMoving } from '../pace/useMoving'
import { FAR, NEAR } from './draw/detail'
import { townMaterial } from './draw/material'
import { handOver } from './draw/upload'
import { FINE } from './draw/weld'
import { wordSheet } from './draw/words'
import { boardTowns } from './handle'
import { Keeper, type Form, type MakeForm } from './Keeper'
import { residentsOf, placeOf, type Resident } from './residents'
import { townSeed } from './seed'
import { openStudio } from './studio'

const statueDetail = ({ surface, detail }: Preset) => (surface === 'finest' ? 'finest' : detail)

/** Goes up each time the graphics card comes back after giving up, when everything on it has gone. Null while it is away. */
function useCard(canvas: HTMLCanvasElement) {
  const [card, setCard] = useState<number | null>(0)
  const last = useRef(0)
  useEffect(() => {
    const lost = () => setCard(null)
    const back = () => setCard(++last.current)
    canvas.addEventListener('webglcontextlost', lost)
    canvas.addEventListener('webglcontextrestored', back)
    return () => {
      canvas.removeEventListener('webglcontextlost', lost)
      canvas.removeEventListener('webglcontextrestored', back)
    }
  }, [canvas])
  return card
}

/** Everybody's town, out on the water round the board. It is fetched by itself, once the board has been drawn; see TownsOnBoard.tsx. */
export function Towns() {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const quality = useQuality()
  const latest = useRef(quality)
  latest.current = quality
  const state = useGame((s) => s.state)
  const myId = useGame((s) => s.myId)
  const card = useCard(gl.domElement)
  const [keeper, setKeeper] = useState<Keeper | null>(null)
  const residents = useRef<readonly Resident[]>([])
  const tell = useMoving('town')

  useEffect(() => {
    if (card === null) return
    const makeForm: MakeForm = (drawn, detail): Form => {
      const { town, step } = handOver(gl, drawn)
      const { material, light } = townMaterial({ map: town.heights, paint: town.paints, steps: detail.steps })
      light.uEnds.value = drawn.mesh.ends.slice(1)
      const mesh = new Mesh(town.geometry, material)
      mesh.scale.setScalar(TOWN_SCALE / FINE)
      mesh.raycast = () => {} // its corners are on the graphics card alone
      let compiled = false
      const judgeAgain = holdJudgement()
      void compileFor(finishes(latest.current) ? elsewhere : null, gl, mesh, camera, scene).catch(() => {}).then(() => { compiled = true; judgeAgain() })
      return { mesh, light, ranges: drawn.mesh.ranges, steps: detail.steps, step: () => step() && compiled, dispose() { judgeAgain(); town.dispose(); material.dispose() } }
    }
    const made = new Keeper(openStudio(), makeForm, (piece) => shapeOf(piece, statueDetail(latest.current)), boardTowns)
    setKeeper(made)
    return () => {
      setKeeper(null)
      made.dispose()
      wordSheet().dispose() // it is written once for the page, and goes to the card again if it is wanted again
    }
  }, [gl, scene, camera, card])

  const { towns } = quality
  const { players, turnId, phase } = state ?? {}
  const seed = useMemo(() => (state ? townSeed(state) : 0), [state])
  useEffect(() => { residents.current = [] }, [seed])
  useEffect(() => {
    if (!keeper || !players || phase === 'lobby') return
    const all = (residents.current = residentsOf({ players }, residents.current))
    const places = new Map(all.map(({ id, street }) => [id, TOWN_PLACES[placeOf(street, all, myId)]]))
    keeper.want({ seed, residents: all, places, myId, turnId: turnId ?? null, far: FAR[towns], near: NEAR[towns] })
  }, [keeper, players, phase, turnId, myId, seed, towns])

  useFrame((_, delta) => {
    const subject = director.visit?.subject
    const moment = { camera, visited: subject?.kind === 'town' ? subject.playerId : null, sun: look.keyFrom, lamps: uniforms.lamps.value, still: useSettings.getState().reducedMotion }
    tell(keeper?.tick(delta, moment) ?? false)
  })

  return keeper && <primitive object={keeper.group} />
}
