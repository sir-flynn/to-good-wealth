import type { Site } from '../../maps/site'
import type { Making } from '../about'
import { readyGround } from './ground'
import { buildPlain } from './model'
import { paintPlain } from './paint'
import { type Heights, reliefOf } from './relief'
import { FAR, NEAR } from './skyline'
import { TOLD } from './told'
import { type Look, standing } from './view'

/** How a place is made that has nothing but its pack. */
export function makingOf(id: string, given: Site, look?: Look, relief?: Heights[]): Making | undefined {
  const told = Object.hasOwn(TOLD, id) ? TOLD[id] : undefined
  if (!told) return undefined
  const site = readyGround(id, given, relief && reliefOf(relief), look)
  const stand = standing(site, told, look)
  return {
    stood: stand.stood,
    build: (_, detail) => buildPlain(id, site, told, stand, detail),
    middle: [0, 0], near: NEAR, far: FAR,
    plan: (pen, size, square) => paintPlain(pen, size, square, site, told, stand),
  }
}
