import { type BufferGeometry, type Material, Mesh, type Texture } from 'three'
import type { LoadedMap } from '../maps/upload'
import { buildBall } from './ball'
import { createBallMaterial } from './ballMaterial'
import { buildBand, buildMetal } from './stand'
import { createBandMaterial, createGold, letterBand } from './standMaterials'

/** In radii of the ball. Any nearer and its sides could be counted; from further off, as at the table, the finer ones are smaller than a dot. */
const CLOSE = 14
const FAR_SIDES = 96

/** The ball and what is lit or gilded of its stand, each about the middle of a ball of radius 1. The stone it rests on is the board's. */
export interface GlobePiece {
  /** Turned by whoever holds it. North is up and Greenwich faces +x, as `placeVector` has it. */
  ball: Mesh
  band: Mesh
  metal: Mesh
  /** Shapes fine enough for the camera, given how many radii it is from the middle of the ball. */
  fit(away: number): void
  dispose(): void
}

export interface GlobeOptions {
  /** How many sides the ball has all round when the camera is close to it. */
  sides: number
  /** Lets the page draw between two pieces of work. */
  breathe: () => Promise<void>
  signal: AbortSignal
}

export async function buildGlobe({ look, lie, cloud, land }: LoadedMap, steep: number, { sides, breathe, signal }: GlobeOptions): Promise<GlobePiece> {
  const made: { dispose(): void }[] = []
  const keep = <T extends BufferGeometry | Material | Texture>(thing: T) => {
    made.push(thing)
    return thing
  }
  const dispose = () => made.forEach(thing => thing.dispose())
  const next = async () => {
    await breathe()
    signal.throwIfAborted()
  }
  try {
    const words = keep(await letterBand())
    await next()
    const far = { ball: keep(buildBall(land, FAR_SIDES)), band: keep(buildBand(false)), metal: keep(buildMetal(false)) }
    let close = far
    if (sides > FAR_SIDES) {
      await next()
      const ball = keep(buildBall(land, sides))
      await next()
      close = { ball, band: keep(buildBand(true)), metal: keep(buildMetal(true)) }
    }
    await next()
    const ball = new Mesh(far.ball, keep(createBallMaterial({ look, lie, cloud, steep })))
    const band = new Mesh(far.band, keep(createBandMaterial(words)))
    const metal = new Mesh(far.metal, keep(createGold()))
    for (const mesh of [ball, band, metal]) mesh.receiveShadow = true
    ball.castShadow = metal.castShadow = true // the band is within the shadow of its rims
    return {
      ball, band, metal, dispose,
      fit(away) {
        const shapes = away < CLOSE ? close : far
        ball.geometry = shapes.ball
        band.geometry = shapes.band
        metal.geometry = shapes.metal
      },
    }
  } catch (error) {
    dispose()
    throw error
  }
}
