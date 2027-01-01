import type { Site } from '../../maps/site'
import type { Making } from '../about'
import { paintMade } from '../built/around'
import { madeReady } from '../built/ground'
import type { Made } from '../built/kind'
import { raiseOver } from '../built/overhead'
import { packed } from '../kit/shape'
import { levelled } from './level'
import { readyGround } from './ground'
import { buildPlain } from './model'
import { paintPlain } from './paint'
import { type Heights, reliefOf } from './relief'
import { FAR, NEAR } from './skyline'
import { type Told, TOLD } from './told'
import { type Look, standing } from './view'

/** How a place is made on the ground of its pack: with what somebody has built for it, or with what the map alone can tell. */
export function makingOf(id: string, given: Site, look?: Look, relief?: Heights[], made?: Made | null): Making | undefined {
  const told = Object.hasOwn(TOLD, id) ? TOLD[id] : undefined
  if (!told) return undefined
  if (made) return withMade(id, levelled(given, relief && reliefOf(relief)), told, made, look)
  const site = readyGround(id, given, relief && reliefOf(relief), look)
  const stand = standing(site, told, look)
  return {
    stood: stand.stood,
    build: (_, detail) => buildPlain(id, site, told, stand, detail),
    middle: [0, 0], near: NEAR, far: FAR,
    plan: (pen, size, square) => paintPlain(pen, size, square, site, told, stand),
  }
}

function withMade(id: string, given: Site, usual: Told, made: Made, look?: Look): Making {
  const site = madeReady(given, made)
  const { ours: _, style: __, ...rest } = usual
  const told: Told = { ...rest, ...made.look, home: usual.home }
  const stand = standing(site, told, look, true)
  const near = made.near ?? NEAR
  return {
    stood: { ...stand.stood, near },
    build(_site, detail) {
      const model = buildPlain(id, site, told, stand, detail, made)
      raiseOver(stand.stood.roofs, model, (made.turn ?? 0) * Math.PI / 180, stand.ground)
      return { ...model, shapes: Object.fromEntries(Object.entries(model.shapes).map(([key, shape]) => [key, packed(shape)])) }
    },
    middle: [0, 0], near, far: FAR,
    plan(pen, size, square) {
      paintPlain(pen, size, square, site, told, stand)
      if (square === near) paintMade(pen, size, made)
    },
  }
}
