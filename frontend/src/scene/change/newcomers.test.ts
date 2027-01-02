import { BoxGeometry, Mesh, MeshBasicMaterial, PerspectiveCamera, Scene } from 'three'
import { expect, it } from 'vitest'
import { Newcomers } from './newcomers'
import type { Preparation } from './preparation'

const mesh = () => new Mesh(new BoxGeometry(), new MeshBasicMaterial())
const camera = new PerspectiveCamera()
const isSeen = (thing: Mesh) => thing.layers.test(camera.layers)

function door(atHand = false) {
  const scene = new Scene()
  let finish = () => {}
  const made: unknown[] = []
  const preparation = {
    isKnown: () => false,
    isAtHand: () => atHand,
    make: (things: unknown[]) => {
      made.push(...things)
      return new Promise<void>((resolve) => { finish = resolve })
    },
  } as unknown as Preparation
  return { scene, made, newcomers: new Newcomers(scene, () => camera, preparation), finish: () => { finish(); return new Promise((resolve) => setTimeout(resolve)) } }
}

it('keeps back what joins the board until it is ready, and lets it in together', async () => {
  const { scene, made, newcomers, finish } = door()
  const [stone, piece, glass] = [mesh(), mesh(), mesh()]
  scene.add(stone)
  newcomers.welcome([stone])
  scene.add(piece.add(glass))
  newcomers.look()
  newcomers.look()
  expect([stone, piece, glass].map(isSeen)).toEqual([true, false, false])
  expect(made).toEqual([piece, glass])
  await finish()
  expect([stone, piece, glass].map(isSeen)).toEqual([true, true, true])
})

it('lets in at once what the graphics card has all the shaders for', () => {
  const { scene, made, newcomers } = door(true)
  const piece = mesh()
  scene.add(piece)
  newcomers.look()
  expect([isSeen(piece), made.length]).toEqual([true, 0])
})

it('never hides what was there already, whatever it is made of now', () => {
  const { scene, newcomers } = door()
  const stone = mesh()
  scene.add(stone)
  newcomers.welcome([stone])
  stone.material = new MeshBasicMaterial()
  newcomers.look()
  expect(isSeen(stone)).toBe(true)
})

it('hides nothing for good: whoever still waits at the end is let in, also two that share their layers', () => {
  const { scene, newcomers } = door()
  const [before, paint] = [mesh(), mesh()]
  before.layers = paint.layers
  scene.add(before, paint)
  newcomers.look()
  expect([before, paint].map(isSeen)).toEqual([false, false])
  newcomers.end()
  expect([before, paint].map(isSeen)).toEqual([true, true])
})
