import { PerspectiveCamera, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { frame, NO_INSETS } from '../scene/camera/framing'
import { Dolly } from '../scene/camera/Dolly'
import { cameraInsets, displayInsets } from '../scene/camera/shot'
import { DREAM_PLOTS, HOUSE_POSITION, standingOn } from '../scene/layout'
import { frameOf, type Lies, reelInsets } from './frame'
import { type Beat, SCENES } from './script'
import { type ShotName, shotFor } from './shots'

const FRAME = 1 / 60
const HOLD_SECONDS = 2
const WINDOWS = [[1440, 900], [1366, 650], [390, 844], [390, 664], [820, 1180], [844, 390], [2560, 1080]] as const

const idle = (beats: Beat[]): Beat[] => beats.flatMap((beat) => [beat, ...(beat.ask ? idle(beat.ask.answers[beat.ask.idle]) : [])])
const DEALT: Lies = { ring: 'inner', dealt: true }
const TOUR = SCENES.flatMap(idle).flatMap(({ via, shot, cut, table }) => [...(via ? [via] : []), shot].map((name) => ({ name, cut, lies: table ? { ...DEALT, dealt: table === 'move' } : null })))

const inHouse = ({ x, y, z }: Vector3) => y < 3 && Math.abs(x - HOUSE_POSITION[0]) < 5.8 && z < HOUSE_POSITION[2] + 0.4 && z > HOUSE_POSITION[2] - 4.9
const inDream = ({ x, y, z }: Vector3) => y < 2.8 && DREAM_PLOTS.map(plot => standingOn(plot, 'alpine-winter').position).some(([px, , pz]) => Math.hypot(x - px, z - pz) < 1.9)

it.each(WINDOWS)('never flies through a wall or under the water in a window of %i by %i', (width, height) => {
  const camera = new PerspectiveCamera()
  const target = new Vector3()
  const lens = { x: 0, y: 0 }
  const dolly = new Dolly()
  const place = (name: ShotName, lies: Lies | null) => shotFor(name, { width, height, insets: reelInsets(frameOf(width, height), lies) })
  camera.position.set(-4.5, 6, 10)
  dolly.begin(camera, target, lens)
  for (const { name, cut, lies } of TOUR) {
    const shot = { ...place(name, lies), ...(cut === 'later' && { seconds: 0 }) }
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
  expect(reelInsets(frameOf(1440, 900), null).right).toBe(NO_INSETS.right)
  expect(reelInsets(frameOf(1440, 900), DEALT).right).toBeGreaterThan(300)
  for (const [width, height] of [[320, 568], [360, 640], [390, 664], [390, 844]]) {
    const { top, bottom } = reelInsets(frameOf(width, height), DEALT)
    expect(height - top - bottom).toBeGreaterThan(80)
  }
})

it('aims fireworks by what stands in front of the shot, not by the panels a game would have', () => {
  const [width, height] = [390, 844]
  const insets = reelInsets(frameOf(width, height), null)
  const panels = { ...NO_INSETS, bottom: 608 }
  expect(displayInsets(null, panels)).toBe(panels)
  expect(displayInsets(shotFor('terrace', { width, height, insets }), panels)).toBe(insets)
  const { top, bottom } = displayInsets(shotFor('bay', { width, height, insets }), panels)
  const opensAt = top + (height - top - bottom) * 0.2
  expect(opensAt).toBeGreaterThan(insets.top + 40)
  expect(opensAt).toBeLessThan(height * 0.3)
})

it('keeps clear of the safe edges of a phone as well', () => {
  const [bare, notched] = [[], [47, 0, 34, 0]].map((safe) => reelInsets(frameOf(390, 844 + (safe[0] ?? 0) + (safe[2] ?? 0), safe), DEALT))
  expect([notched.top - bare.top, notched.bottom - bare.bottom]).toEqual([47, 34])
})
