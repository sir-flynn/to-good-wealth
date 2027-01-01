import { useFrame, useThree } from '@react-three/fiber'
import { type RefObject, useEffect, useMemo, useRef, useState } from 'react'
import { look, uniforms } from '../../environment/atmosphere'
import { useGame } from '../../net/store'
import { shapeOf } from '../../pieces/shape'
import { type Preset, useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { useLayout } from '../../ui/useLayout'
import { director } from '../camera/director'
import { compileFor, elsewhere } from '../compile'
import { finishes } from '../effects/finishing'
import { TOWN_PLACES, TOWN_SCALE } from '../layout'
import { holdJudgement } from '../pace/FrameTimes'
import { useMoving } from '../pace/useMoving'
import { stage } from '../stage/stage'
import { coveredIn, useBoard } from '../store'
import { clearIn } from './clearest'
import { FAR, NEAR } from './draw/detail'
import { inTwoCalls } from './draw/handOver'
import { townMaterial } from './draw/material'
import { handOver } from './draw/upload'
import { FINE } from './draw/weld'
import { sendSigns, wordSheet } from './draw/words'
import { boardTowns } from './handle'
import { Keeper, type Form, type MakeForm } from './Keeper'
import { placeOf, placesFor, residentsOf, streetsOf, type Resident } from './residents'
import { townSeed } from './seed'
import { openStudio } from './studio'
import { warmTowns } from './warmth'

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

/** Has the towns' shaders at hand from the lobby on, and kept from one game to the next. Says when a town may be drawn with them. */
function useWarmth(card: number | null): RefObject<boolean> {
  const warm = useRef(false)
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const quality = useQuality()
  const { towns, arrival } = quality
  const offScreen = finishes(quality)
  useEffect(() => {
    if (card === null) return
    const judgeAgain = holdJudgement()
    const { ready, dispose } = warmTowns(gl, offScreen ? elsewhere : null, scene, camera, { towns, arrival })
    let current = true
    void ready.catch(() => {}).then(() => {
      judgeAgain()
      if (current) warm.current = true // or without them, if it failed: the first picture of a town then waits for its own
    })
    return () => {
      current = warm.current = false
      judgeAgain()
      dispose()
    }
  }, [gl, scene, camera, card, towns, arrival, offScreen])
  return warm
}

/** Everybody's town, out on the water round the board, once there is a game. It is fetched by itself, once the board has been drawn; see TownsOnBoard.tsx. */
export function Towns({ playing }: { playing: boolean }) {
  const card = useCard(useThree((s) => s.gl.domElement))
  const warm = useWarmth(card)
  return playing && <TownsInPlay card={card} warm={warm} />
}

function TownsInPlay({ card, warm }: { card: number | null; warm: RefObject<boolean> }) {
  const gl = useThree((s) => s.gl)
  const scene = useThree((s) => s.scene)
  const camera = useThree((s) => s.camera)
  const quality = useQuality()
  const latest = useRef(quality)
  latest.current = quality
  const state = useGame((s) => s.state)
  const myId = useGame((s) => s.myId)
  const [keeper, setKeeper] = useState<Keeper | null>(null)
  const residents = useRef<readonly Resident[]>([])
  const tell = useMoving('town')

  useEffect(() => {
    if (card === null) return
    const makeForm: MakeForm = (drawn, detail): Form => {
      const { town, step } = handOver(gl, drawn)
      const { material, first, light } = townMaterial({ map: town.heights, paint: town.paints, steps: detail.steps })
      light.uEnds.value = drawn.mesh.ends.slice(1)
      const mesh = inTwoCalls(town.geometry, { material, first })
      mesh.scale.setScalar(TOWN_SCALE / FINE)
      mesh.raycast = () => {} // its corners are on the graphics card alone
      let [compiled, gone] = [false, false]
      const judgeAgain = holdJudgement()
      void compileFor(finishes(latest.current) ? elsewhere : null, gl, mesh, camera, scene, () => !gone).catch(() => {}).then(() => { compiled = true; judgeAgain() })
      return { mesh, light, ranges: drawn.mesh.ranges, steps: detail.steps, step: () => step() && compiled, dispose() { gone = true; judgeAgain(); town.dispose(); material.dispose(); first.dispose() } }
    }
    const made = new Keeper(openStudio(), makeForm, (piece) => shapeOf(piece, statueDetail(latest.current)), boardTowns)
    setKeeper(made)
    return () => {
      setKeeper(null)
      made.dispose(gl.getContext().isContextLost())
      wordSheet().dispose() // it is written once for the page, and goes to the card again if it is wanted again
    }
  }, [gl, scene, camera, card])

  const { towns } = quality
  const { players, turnId, phase, streets } = state ?? {}
  const seed = useMemo(() => (state ? townSeed(state) : 0), [state])
  const { width, height } = useThree((s) => s.size)
  const layout = useLayout()
  /** Settled once for a game, so that no town moves when the window changes. */
  const places = useRef<number[] | null>(null)
  useEffect(() => {
    residents.current = []
    places.current = null
  }, [seed])
  useEffect(() => {
    if (!keeper || !players || phase === 'lobby') return
    const all = (residents.current = residentsOf({ players }, residents.current))
    if (!all.length) return
    const dealt = (places.current ??= placesFor(streetsOf({ streets }, all), clearIn(width, height, layout, coveredIn(useBoard.getState()))))
    const where = new Map(all.map(({ id, street }) => [id, TOWN_PLACES[placeOf(street, all, myId, dealt)]]))
    keeper.want({ seed, residents: all, places: where, myId, turnId: turnId ?? null, far: FAR[towns], near: NEAR[towns] })
  }, [keeper, players, phase, streets, turnId, myId, seed, towns, width, height, layout])

  // the game's own line may come back without the browser having noticed that it was gone
  useEffect(() => {
    if (!keeper) return
    const retry = () => keeper.retry()
    addEventListener('online', retry)
    const unsubscribe = useGame.subscribe(({ status }, before) => { if (status === 'open' && before.status !== 'open') retry() })
    return () => {
      removeEventListener('online', retry)
      unsubscribe()
    }
  }, [keeper])

  useFrame((_, delta) => {
    const subject = director.visit?.subject
    const moment = { camera, visited: subject?.kind === 'town' ? subject.playerId : null, sun: look.keyFrom, lamps: uniforms.lamps.value, still: useSettings.getState().reducedMotion, shown: stage.boardShown }
    if (moment.shown && sendSigns(gl)) return
    tell((warm.current && keeper?.tick(delta, moment)) || false)
  })

  return keeper && <primitive object={keeper.group} />
}
