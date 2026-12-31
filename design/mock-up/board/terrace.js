// The playing board exactly as in the game, without its old walkways: both rings, globe, dice and pieces.
import { Group, Mesh, MeshStandardMaterial } from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { makeFinishes } from '@game/pieces/kit/finishes'
import { sculpt } from '@game/pieces/sculpt'
import { buildInlays, buildLitIcon, buildOutline, buildTerrace } from '@game/scene/board/geometry'
import { dicePose } from '@game/scene/dice/dicePose'
import { buildDie } from '@game/scene/dice/dieGeometry'
import { DICE_DECK, DREAM_PLOTS, RINGS, tileOf } from '@game/scene/layout'
import { pathPose } from '@game/scene/pieces/travel'


/** Who stands where in the mock-up. */
const PIECES = [
  { piece: 'roadster', colour: '#C0503F', ring: 'outer', pos: 3 },
  { piece: 'balloon', colour: '#5E8FB0', ring: 'outer', pos: 28 },
  { piece: 'sailing-boat', colour: '#D9A441', ring: 'outer', pos: 18 },
  { piece: 'greyhound', colour: '#6FA287', ring: 'inner', pos: 11 },
]

const mesh = (geometry, material, cast = true) => {
  const made = new Mesh(geometry, material)
  made.castShadow = cast
  made.receiveShadow = true
  return made
}

function dice(bronze) {
  const group = new Group()
  group.position.set(DICE_DECK.x, DICE_DECK.top, DICE_DECK.z)
  const { width, depth } = DICE_DECK
  const bars = [-1, 1].flatMap(s => [
    new RoundedBoxGeometry(width, 0.055, 0.045, 1, 0.01).translate(0, 0.0275, (s * (depth - 0.045)) / 2),
    new RoundedBoxGeometry(0.045, 0.055, depth - 0.09, 1, 0.01).translate((s * (width - 0.045)) / 2, 0.0275, 0),
  ])
  group.add(mesh(mergeGeometries(bars), bronze))
  const geometry = buildDie()
  const material = new MeshStandardMaterial({ vertexColors: true, roughness: 0.35 })
  for (const [i, value] of [3, 5].entries()) {
    const die = mesh(geometry, material)
    dicePose(7, i, 2, value, 1, die.position, die.quaternion)
    group.add(die)
  }
  return group
}

function piece({ piece, colour, ring, pos }) {
  const made = mesh(sculpt(piece, 'high'), makeFinishes(colour, 'high'))
  const pose = pathPose(ring, pos)
  const across = -0.2 * RINGS[ring].pitch
  made.position.set(pose.x + Math.cos(pose.yaw) * across, pose.y, pose.z - Math.sin(pose.yaw) * across)
  made.rotation.set(0, pose.yaw, 0)
  made.scale.setScalar(1.3)
  made.name = `piece ${piece}`
  return made
}

/** `world` is the globe that stands in the middle: { group, turn }. */
export function buildBoard(stone, world) {
  const group = new Group()
  group.name = 'board'
  // the game lays its walkways along with the paving; with no corners to join there is nothing to lay
  for (const plot of DREAM_PLOTS) plot.path = []
  for (const [finish, geometry] of buildTerrace({ detail: 'high', surface: 'fine' })) group.add(mesh(geometry, stone.paving[finish]))
  group.add(mesh(buildInlays(false), stone.paleInlay, false), mesh(buildInlays(true), stone.darkInlay, false))
  const pieces = PIECES.map(piece)
  group.add(world.group, dice(stone.bronze), ...pieces)

  // whose turn it is
  const [turn] = PIECES
  const outline = new Mesh(buildOutline(RINGS[turn.ring].pitch - 0.05), new MeshStandardMaterial({ color: '#ffb469', emissive: '#ffb469', emissiveIntensity: 2.2 }))
  outline.position.set(...tileOf(turn.ring, turn.pos).position)
  group.add(outline, new Mesh(buildLitIcon(turn.ring, turn.pos), stone.litInlay))
  return { group, pieces, update: world.turn }
}
