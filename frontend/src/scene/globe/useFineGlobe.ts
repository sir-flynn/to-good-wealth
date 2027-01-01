import { useThree } from '@react-three/fiber'
import { useEffect, useRef, useState } from 'react'
import { Group } from 'three'
import there from 'virtual:world-there'
import { useQuality } from '../../settings/quality'
import { useSettings } from '../../settings/store'
import { untilThere } from '../../spare'
import type { GlobePiece } from '../../world'
import { compileFor, elsewhere } from '../compile'
import { finishes } from '../effects/finishing'
import { giveWay } from '../pace/backlog'
import { holdJudgement } from '../pace/FrameTimes'
import { useBoard } from '../store'
import { mayFetchWorld, savesData } from '../world/allowed'
import { useAway } from '../world/away'
import { closeWorld, theWorld } from '../world/theWorld'
import { drawnByProcessor } from '../world/useWay'
import { boardGlobe } from './boardGlobe'

/** The board has just appeared, and the dreams are still being fetched and sculpted. */
const FIRST_MS = 2500
const LOOK_AGAIN_MS = 400

function pause(ms: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const give = () => {
      clearTimeout(timer)
      reject(signal.reason)
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', give) // it waits like this over and over for as long as somebody plays
      resolve()
    }, ms)
    signal.addEventListener('abort', give, { once: true })
  })
}

/** Nothing is rolling or walking, nobody is away or setting off, which a change of globe would end, and the tab is in view. */
export async function calm(signal: AbortSignal) {
  signal.throwIfAborted()
  while (document.hidden || boardGlobe.held || useAway.getState().folded || useBoard.getState().moving.length) await pause(LOOK_AGAIN_MS, signal)
}

interface Made { piece: GlobePiece; sides: number }

/**
 * The finer globe, once the board has been drawn and the map of the whole world has come. Null until then, and for good where there are no
 * maps, where they are not wanted, and once the graphics card has given up.
 */
export function useFineGlobe(): GlobePiece | null {
  const gl = useThree(s => s.gl)
  const scene = useThree(s => s.scene)
  const camera = useThree(s => s.camera)
  const quality = useQuality()
  const { maps, globe: sides } = quality
  const drawn = useBoard(s => s.picture === 'drawn')
  const reducedMotion = useSettings(s => s.reducedMotion)
  const refused = useSettings(s => !s.world)
  const slowly = useAway(s => s.slowly)
  const nowhere = useAway(s => s.lost)
  const [lost, setLost] = useState(false)
  const [made, setMade] = useState<Made | null>(null)
  const standing = useRef<Made | null>(null)
  const wanted = drawn && !lost && !nowhere && mayFetchWorld({ there: there[maps], reducedMotion, savesData: savesData(), noCard: drawnByProcessor() && !slowly, refused })

  useEffect(() => {
    if (!wanted || standing.current?.sides === sides) return
    const stop = new AbortController()
    const { signal } = stop
    async function make() {
      await pause(FIRST_MS, signal)
      await calm(signal)
      const world = await theWorld(gl, maps)
      await untilThere('world', () => world.maps.whole(signal), signal) // which may take as long as the connection does, and the machine is judged as usual meanwhile
      const judgeAgain = holdJudgement() // a slow picture now says nothing of how the machine copes with the board
      const takeBack = giveWay(gl)
      let piece: GlobePiece | null = null
      try {
        piece = await world.buildGlobe({ sides, signal })
        await compileFor(finishes(quality) ? elsewhere : null, gl, new Group().add(piece.ball, piece.band, piece.metal), camera, scene, () => !signal.aborted)
        judgeAgain()
        takeBack()
        await calm(signal) // it changes between two pictures, and never under a journey
      } catch (error) {
        piece?.dispose()
        throw error
      } finally {
        judgeAgain()
        takeBack()
      }
      standing.current = { piece, sides }
      setMade(standing.current)
    }
    make().catch(error => { if (!signal.aborted) console.warn('The board keeps its usual globe.', error) })
    return () => stop.abort(new Error('The globe is not wanted any more'))
  }, [wanted, sides, maps, quality, gl, scene, camera])

  // nobody who wants less movement is flown anywhere, so the usual globe comes back, and with it goes the way through
  useEffect(() => {
    if (!reducedMotion) return
    standing.current = null
    setMade(null)
  }, [reducedMotion])

  // the one before is let go of only once this one stands in its place
  useEffect(() => () => made?.piece.dispose(), [made])

  useEffect(() => {
    const canvas = gl.domElement
    const give = () => {
      standing.current = null
      boardGlobe.withdraw()
      setLost(true)
      setMade(null)
    }
    canvas.addEventListener('webglcontextlost', give)
    return () => canvas.removeEventListener('webglcontextlost', give)
  }, [gl])

  useEffect(() => { if (lost) closeWorld() }, [lost])
  useEffect(() => closeWorld, [gl])

  return made?.piece ?? null
}
