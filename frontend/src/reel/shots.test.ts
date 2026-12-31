import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { frame, NO_INSETS } from '../scene/camera/framing'
import { Dolly } from '../scene/camera/Dolly'
import { cameraInsets, displayInsets } from '../scene/camera/shot'
import { DREAM_PLOTS, HOUSE_POSITION, standingOn } from '../scene/layout'
import { reelInsets } from './insets'
import { type Beat, SCENES } from './script'
import { type ShotName, shotFor } from './shots'

const FRAME = 1 / 60
const HOLD_SECONDS = 2
const WINDOWS = [['laptop', 1440, 900], ['portrait', 390, 844], ['portrait', 820, 1180], ['landscape', 844, 390], ['laptop', 2560, 1080]] as const

const idle = (beats: Beat[]): Beat[] => beats.flatMap((beat) => [beat, ...(beat.ask ? idle(beat.ask.answers[beat.ask.idle]) : [])])
const TOUR = SCENES.flatMap(idle).flatMap(({ via, shot, cut, table }) => [...(via ? [via] : []), shot].map((name) => ({ name, cut, table: Boolean(table) })))

const inHouse = ({ x, y, z }: Vector3) => y < 3 && Math.abs(x - HOUSE_POSITION[0]) < 5.8 && z < HOUSE_POSITION[2] + 0.4 && z > HOUSE_POSITION[2] - 4.9
const inDream = ({ x, y, z }: Vector3) => y < 2.8 && DREAM_PLOTS.map(plot => standingOn(plot, 'alpine-winter').position).some(([px, , pz]) => Math.hypot(x - px, z - pz) < 1.9)

it.each(WINDOWS)('never flies through a wall or under the water in a %s window of %i by %i', (layout, width, height) => {
  const camera = new PerspectiveCamera()
  const target = new Vector3()
  const lens = { x: 0, y: 0 }
  const dolly = new Dolly()
  const place = (name: ShotName, table: boolean) => shotFor(name, { width, height, insets: reelInsets(layout, width, height, table) })
  camera.position.set(-4.5, 6, 10)
  dolly.begin(camera, target, lens)
  for (const { name, cut, table } of TOUR) {
    const shot = { ...place(name, table), ...(cut === 'later' && { seconds: 0 }) }
    const framing = frame(shot.view, width, height, cameraInsets(shot))
    for (let t = 0; t < HOLD_SECONDS; t += FRAME) {
      dolly.move(camera, target, lens, shot, framing, { piece: null, waiting: false }, FRAME)
      const where = `${name} at ${camera.position.toArray().map((n) => n.toFixed(1)).join()}`
      expect(camera.position.y, where).toBeGreaterThan(0.9)
      expect(inHouse(camera.position), where).toBe(false)
      expect(inDream(camera.position), where).toBe(false)
    }
  }
})

it('gives the picture the room that the card leaves', () => {
  expect(reelInsets('laptop', 1440, 900, false).right).toBe(NO_INSETS.right)
  expect(reelInsets('laptop', 1440, 900, true).right).toBeGreaterThan(300)
  for (const [width, height] of [[320, 568], [360, 640], [390, 844]]) {
    const { top, bottom } = reelInsets('portrait', width, height, true)
    expect(height - top - bottom).toBeGreaterThan(80)
  }
})

it('aims fireworks by what stands in front of the shot, not by the panels a game would have', () => {
  const [width, height] = [390, 844]
  const insets = reelInsets('portrait', width, height, false)
  const panels = { ...NO_INSETS, bottom: 608 }
  expect(displayInsets(null, panels)).toBe(panels)
  expect(displayInsets(shotFor('terrace', { width, height, insets }), panels)).toBe(insets)
  const { top, bottom } = displayInsets(shotFor('bay', { width, height, insets }), panels)
  const opensAt = top + (height - top - bottom) * 0.2
  expect(opensAt).toBeGreaterThan(insets.top + 40)
  expect(opensAt).toBeLessThan(height * 0.3)
})
