import { Box3, Matrix4, Mesh, PerspectiveCamera, Ray, Raycaster, Sphere, Vector3 } from 'three'
import { expect, it } from 'vitest'
import { entryOf } from '../../models/dreams/entries'
import { DREAM_IDS, type DreamId } from '../../net/protocol'
import type { Layout } from '../../ui/useLayout'
import { buildLitIcon, RING_NAMES } from '../board/geometry'
import { buildHouse } from '../../models/house/build'
import { buildModel } from '../../models/sculpt/model'
import { AQUALOT, DREAM_PLOTS, GLOBE, HOUSE_POSITION, HOUSE_SCALE, type Plot, PLOT_SCALE, standingOn, tileOf } from '../layout'
import { AT_SEA } from '../seats'
import { ringCount } from '../spaces'
import { aqualotView, closeView, cramped, defaultView, dreamView, FOV, frame, HOUSE_VIEW, houseReach, type Insets, NO_INSETS, type View, viewDirection, wideView } from './framing'
import { insetsFor, insetsForBay, insetsForClose, insetsForTown, type Screen, tooThinForLabels } from './insets'
import { placesFor } from '../../ui/table/places'

const CASES: [string, number, number, Insets][] = [
  ['laptop', 1440, 900, { ...NO_INSETS, right: 340, top: 64 }],
  ['ultrawide', 2560, 1080, NO_INSETS],
  ['portrait phone', 390, 844, { ...NO_INSETS, bottom: 360, top: 56 }],
  ['landscape phone', 844, 390, { ...NO_INSETS, right: 300 }],
  ['tablet', 820, 1180, NO_INSETS],
]

/** Fails if any point leaves the clear part, and returns how much of that part the points fill. */
function framed(view: View, width: number, height: number, insets: Insets): number {
  const { distance, shiftX, shiftY } = frame(view, width, height, insets)
  const camera = new PerspectiveCamera(FOV, width / height, 0.5, 3000)
  camera.position.copy(viewDirection(view)).multiplyScalar(distance)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  let filled = 0
  for (const point of view.points) {
    const p = new Vector3(...point).project(camera)
    const x = ((p.x + shiftX + 1) / 2) * width
    const y = ((1 - p.y - shiftY) / 2) * height
    expect(x).toBeGreaterThanOrEqual(insets.left)
    expect(x).toBeLessThanOrEqual(width - insets.right)
    expect(y).toBeGreaterThanOrEqual(insets.top)
    expect(y).toBeLessThanOrEqual(height - insets.bottom)
    const clearW = width - insets.left - insets.right
    const clearH = height - insets.top - insets.bottom
    filled = Math.max(filled, Math.abs(x - insets.left - clearW / 2) / (clearW / 2), Math.abs(y - insets.top - clearH / 2) / (clearH / 2))
  }
  return filled
}

it.each(CASES)('keeps the whole terrace in the clear part of a %s', (_, width, height, insets) => {
  expect(framed(defaultView(width, height, insets), width, height, insets)).toBeGreaterThan(0.9)
})

it.each(CASES)('keeps the whole bay in the clear part of a %s', (_, width, height, insets) => {
  expect(framed(wideView(width, height, insets), width, height, insets)).toBeGreaterThan(0.9)
})

/** Aqualot is looked at where she lies, never on a plot. */
const ON_PLOTS = DREAM_IDS.filter(id => id !== AT_SEA)
/** One dream for each way in there is, as where a dream stands depends on nothing else. */
const WAYS_IN = [...new Map(ON_PLOTS.map(id => [JSON.stringify([entryOf(id).side, entryOf(id).slide]), id])).values()]

it.each(CASES)('keeps every dream on every plot in the clear part of a %s', (_, width, height, insets) => {
  for (const plot of DREAM_PLOTS) for (const id of ON_PLOTS) framed(dreamView(plot, id), width, height, insets)
})

it.each(CASES)('keeps Aqualot at sea in the clear part of a %s', (_, width, height, insets) => {
  expect(framed(aqualotView(), width, height, insets)).toBeGreaterThan(0.7) // a wide window stops short of filling, at the nearest distance
})

it.each([[390, 664], [360, 640]])('shows the space in play when a tall sheet leaves little of a %d by %d phone', (width, height) => {
  const insets = insetsFor('game', 'portrait', width, height, 450)
  expect(cramped(width, height, insets)).toBe(true)
  const whole = defaultView(width, height, insets)
  expect(whole.sink).toBeCloseTo(0)
  const view = closeView(whole, tileOf('outer', 9).position)
  expect(frame(view, width, height, insets).distance).toBeLessThan(frame(whole, width, height, insets).distance)
  expect(framed(view, width, height, insets)).toBeGreaterThan(0.9)
})

it('shows the whole terrace on a phone while a gift is celebrated, unless hardly any of it is clear', () => {
  const left = (covered: number) => insetsFor('game', 'portrait', 390, 844, covered)
  expect(cramped(390, 844, left(560))).toBe(true)
  expect(cramped(390, 844, left(560), true)).toBe(false)
  expect(cramped(390, 844, left(720), true)).toBe(true)
})

it('shows the space in play when a long card covers most of a phone on its side', () => {
  const [width, height] = [844, 390]
  expect(cramped(width, height, insetsFor('game', 'landscape', width, height, 320))).toBe(false)
  const insets = insetsFor('game', 'landscape', width, height, 600)
  expect(cramped(width, height, insets)).toBe(true)
  framed(closeView(defaultView(width, height, insets), tileOf('inner', 9).position), width, height, insets)
})

it('leaves the label off a piece that a panel all but covers', () => {
  expect(tooThinForLabels(390, 664, 600)).toBe(true)
  expect(tooThinForLabels(390, 844, 720)).toBe(false)
  expect(tooThinForLabels(390, 664, null)).toBe(false)
  expect(tooThinForLabels(844, 390, 600)).toBe(false)
})

it('folding the sheet away gives the board the room', () => {
  const [width, height] = [390, 844]
  const distance = (covered: number) => {
    const insets = insetsFor('game', 'portrait', width, height, covered)
    return frame(defaultView(width, height, insets), width, height, insets).distance
  }
  expect(distance(120)).toBeLessThan(distance(520))
})

it.each([[390, 844], [390, 664]])('shows the whole bay as large as a phone of %d by %d allows, however tall the sheet was that folded for it', (width, height) => {
  const distance = (covered: number) => {
    const insets = insetsForBay(insetsFor('game', 'portrait', width, height, covered), 'game', 'portrait')
    expect(height - insets.top - insets.bottom).toBeGreaterThan(300)
    const view = wideView(width, height, insets)
    expect(framed(view, width, height, insets)).toBeGreaterThan(0.9)
    return frame(view, width, height, insets).distance
  }
  expect(distance(500)).toBeCloseTo(distance(160), -1)
  expect(distance(500)).toBeLessThan(110) // any further off and the haze takes the colour out of it
})

const WINDOWS: [Layout, number, number][] = [['laptop', 1440, 900], ['laptop', 1280, 720], ['laptop', 2560, 1080], ['landscape', 844, 390], ['portrait', 390, 844]]

it.each(WINDOWS.flatMap(window => ([['near', defaultView], ['wide', wideView]] as const).map(([name, viewFor]) => [name, ...window, viewFor] as const)))('hides no part of any icon behind the globe in the %s view on a %s of %d by %d', (_, layout, width, height, viewFor) => {
  const insets = insetsFor('game', layout, width, height)
  const view = viewFor(width, height, insets)
  const eye = viewDirection(view).multiplyScalar(frame(view, width, height, insets).distance)
  const globe = new Sphere(new Vector3(GLOBE.position[0], GLOBE.centre, GLOBE.position[2]), GLOBE.radius)
  const hidden = RING_NAMES.flatMap(ring => Array.from({ length: ringCount(ring) }, (_, i) => `${ring} ${i}`).filter((_, i) => {
    const corners = buildLitIcon(ring, i).attributes.position
    return Array.from({ length: corners.count }, (_, k) => new Vector3().fromBufferAttribute(corners, k))
      .some(corner => new Ray(corner, eye.clone().sub(corner).normalize()).intersectsSphere(globe))
  }))
  expect(hidden).toEqual([])
})

/** The camera at rest, and the pixels across and down at which it sees a point. */
function resting(view: View, width: number, height: number, insets: Insets) {
  const { distance, shiftX, shiftY } = frame(view, width, height, insets)
  const camera = new PerspectiveCamera(FOV, width / height, 0.5, 3000)
  const centre = new Vector3(...view.centre)
  camera.position.copy(viewDirection(view)).multiplyScalar(distance).add(centre)
  camera.lookAt(centre)
  camera.updateMatrixWorld()
  const pixels = (point: Vector3) => {
    const p = point.clone().project(camera)
    return { x: ((p.x + shiftX + 1) / 2) * width, y: ((1 - p.y - shiftY) / 2) * height }
  }
  return { eye: camera.position, pixels }
}

/** The plinth of a dream on a plot, and room above it for one of ordinary height. */
const standing = (plot: Plot, dreamId: DreamId | null = null) => {
  const { position: [x, , z], rotation } = standingOn(plot, dreamId)
  return [0, 1.5].flatMap(y => [[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b]) => new Vector3(a, 0, b)
    .multiplyScalar(1.5 * PLOT_SCALE).applyAxisAngle(new Vector3(0, 1, 0), rotation).add(new Vector3(x, y, z))))
}

const LAPTOPS = [[1280, 720], [1280, 800], [1366, 768], [1440, 900], [1920, 1080], [2560, 1080]] as const
const SIZES: [Layout, number, number][] = [
  ...LAPTOPS.map(([width, height]): [Layout, number, number] => ['laptop', width, height]), ['landscape', 844, 390], ['portrait', 390, 844],
]

it.each(SIZES)('shows all six of the dreams in the wide view during a game on a %s of %d by %d, whichever they are', (layout, width, height) => {
  const insets = insetsForBay(insetsFor('game', layout, width, height), 'game', layout)
  const { pixels } = resting(wideView(width, height, insets), width, height, insets)
  for (const plot of DREAM_PLOTS) for (const id of WAYS_IN) for (const { x, y } of standing(plot, id).map(pixels)) {
    expect(x).toBeGreaterThanOrEqual(insets.left)
    expect(x).toBeLessThanOrEqual(width - insets.right)
    expect(y).toBeGreaterThanOrEqual(insets.top)
    expect(y).toBeLessThanOrEqual(height - insets.bottom)
  }
})

it.each(['lobby', 'game', 'over'] as Screen[])('has no other dream behind the one looked at closely, on the %s screen', (screen) => {
  const [width, height] = [1280, 800]
  const insets = insetsFor(screen, 'laptop', width, height)
  for (const plot of DREAM_PLOTS) for (const id of WAYS_IN) {
    const view = dreamView(plot, id)
    const { eye, pixels } = resting(view, width, height, insets)
    const ahead = new Vector3(...view.centre).sub(eye).normalize()
    const behind = DREAM_PLOTS.filter(other => other !== plot && standing(other).every(corner => corner.clone().sub(eye).dot(ahead) > 1)).filter(other => {
      const across = standing(other).map(corner => pixels(corner).x)
      return Math.max(...across) > insets.left && Math.min(...across) < width - insets.right
    })
    expect(behind, `${id} on plot ${DREAM_PLOTS.indexOf(plot)}`).toEqual([])
  }
})

it.each(['lobby', 'game', 'over'] as Screen[])('has no dream in front of another that is looked at, whichever they are, on the %s screen', (screen) => {
  for (const [layout, width, height] of WINDOWS) {
    const insets = insetsFor(screen, layout, width, height)
    for (const plot of DREAM_PLOTS) for (const id of WAYS_IN) {
      const view = dreamView(plot, id)
      const { eye, pixels } = resting(view, width, height, insets)
      const ahead = new Vector3(...view.centre).sub(eye).normalize()
      const far = new Vector3(...view.centre).distanceTo(eye)
      const own = standing(plot, id).map(corner => pixels(corner).x)
      const before = DREAM_PLOTS.filter(other => other !== plot).filter(other => WAYS_IN.some(theirs => {
        const near = standing(other, theirs).filter(corner => {
          const depth = corner.clone().sub(eye).dot(ahead)
          return depth > 0.5 && depth < far
        }).map(corner => pixels(corner).x)
        return near.length > 0 && Math.max(...near) > Math.min(...own) && Math.min(...near) < Math.max(...own)
      }))
      expect(before, `${id} on plot ${DREAM_PLOTS.indexOf(plot)}, ${layout} ${width} by ${height}`).toEqual([])
    }
  }
})

it('leaves Aqualot out from behind the dream that is looked at', () => {
  const [width, height] = [1440, 900]
  const insets = insetsFor('game', 'laptop', width, height)
  const { view: hull, at } = { view: aqualotView(), at: new Vector3(...AQUALOT.position) }
  for (const plot of DREAM_PLOTS) for (const id of WAYS_IN) {
    const view = dreamView(plot, id)
    const { eye, pixels } = resting(view, width, height, insets)
    const ahead = new Vector3(...view.centre).sub(eye).normalize()
    if (at.clone().sub(eye).dot(ahead) < 1) continue
    const hers = hull.points.map(point => pixels(new Vector3(...point).add(at)).x)
    const own = standing(plot, id).map(corner => pixels(corner).x)
    expect(Math.max(...hers) < Math.min(...own) || Math.min(...hers) > Math.max(...own), `${id} on plot ${DREAM_PLOTS.indexOf(plot)}`).toBe(true)
  }
})

it.each(['lobby', 'game', 'over'] as Screen[])('has no dream in front of Aqualot or behind her, on the %s screen', (screen) => {
  for (const [layout, width, height] of WINDOWS) {
    const insets = insetsFor(screen, layout, width, height)
    const view = aqualotView()
    const { eye, pixels } = resting(view, width, height, insets)
    const ahead = new Vector3(...view.centre).sub(eye).normalize()
    const hull = view.points.map(([x, y, z]) => pixels(new Vector3(x, y, z).add(new Vector3(...view.centre))).x)
    const across = DREAM_PLOTS.filter(plot => {
      const corners = WAYS_IN.flatMap(id => standing(plot, id)).filter(corner => corner.clone().sub(eye).dot(ahead) > 0.5).map(corner => pixels(corner).x)
      return corners.length > 0 && Math.max(...corners) > Math.min(...hull) && Math.min(...corners) < Math.max(...hull)
    })
    expect(across, `${layout} ${width} by ${height}`).toEqual([])
  }
})

it.each([['laptop', 1280, 800], ['laptop', 1920, 1080], ['landscape', 844, 390], ['portrait', 390, 844]] as [Layout, number, number][])('sees every dream past the house on a %s of %d by %d', (layout, width, height) => {
  const house = new Mesh(buildModel(buildHouse, 'low').solid.applyMatrix4(new Matrix4().makeScale(HOUSE_SCALE, HOUSE_SCALE, HOUSE_SCALE).setPosition(...HOUSE_POSITION)))
  const footprint = new Box3().setFromObject(house)
  for (const screen of ['lobby', 'game', 'over'] as Screen[]) {
    const insets = insetsFor(screen, layout, width, height)
    for (const plot of DREAM_PLOTS) for (const id of WAYS_IN) {
      const { eye } = resting(dreamView(plot, id), width, height, insets)
      const name = `${screen}, ${id} on plot ${DREAM_PLOTS.indexOf(plot)}`
      expect(footprint.containsPoint(eye), name).toBe(false)
      const hidden = standing(plot, id).filter(corner => new Raycaster(eye, corner.clone().sub(eye).normalize(), 0, corner.distanceTo(eye)).intersectObject(house).length > 0)
      expect(hidden, name).toEqual([])
    }
  }
})

it('makes room on a laptop for a card wider than most', () => {
  const right = (covered: number | null) => insetsFor('game', 'laptop', 1366, 650, covered).right
  expect(right(320)).toBe(right(null))
  const insets = insetsFor('game', 'laptop', 1366, 650, 520)
  expect(insets.right).toBeGreaterThan(520)
  framed(defaultView(1366, 650, insets), 1366, 650, insets)
})

it.each(LAPTOPS)('keeps every icon out from under the race and the news at the bottom left of a laptop of %d by %d', (width, height) => {
  const [LINES_WIDE, LINES_HIGH] = [332, 240]
  const insets = insetsFor('game', 'laptop', width, height)
  const { pixels } = resting(defaultView(width, height, insets), width, height, insets)
  for (const ring of RING_NAMES) for (let i = 0; i < ringCount(ring); i++) {
    const corners = buildLitIcon(ring, i).attributes.position
    for (let k = 0; k < corners.count; k++) {
      const { x, y } = pixels(new Vector3().fromBufferAttribute(corners, k))
      expect(x > LINES_WIDE || height - y > LINES_HIGH, `${ring} ${i}`).toBe(true)
    }
  }
})

it.each([[390, 844, 520, 120], [390, 844, 560, 220], [390, 664, 460, 200]])('keeps the space in play out from under the lines at the top of a %d by %d phone, with %d px of sheet and %d of lines', (width, height, covered, lines) => {
  const insets = insetsForClose(insetsFor('game', 'portrait', width, height, covered), height, lines)
  expect(insets.top).toBeCloseTo(Math.min(lines, height * 0.8 - covered))
  expect(insets.top).toBeGreaterThan(insetsFor('game', 'portrait', width, height, covered).top)
  expect(framed(closeView(defaultView(width, height, insets), tileOf('outer', 9).position), width, height, insets)).toBeGreaterThan(0.6)
})

it('has a town above the sheet for somebody who may be reading it, and lower down for somebody who asked and has it folded', () => {
  const insets = insetsFor('game', 'portrait', 390, 844, 520)
  expect(insetsForTown(insets, 'portrait', false)).toMatchObject({ top: 160, bottom: 520 })
  expect(insetsForTown(insets, 'portrait', true)).toMatchObject({ top: 160, bottom: 200 })
  const sideways = insetsFor('game', 'landscape', 844, 390, 340)
  for (const asked of [true, false]) expect(insetsForTown(sideways, 'landscape', asked)).toEqual(sideways)
})

/** What a table covers, with a card out as high as any or with none. */
const TABLES = ['1366x768', '1024x768', '960x560', '390x844', '390x664', '360x740', '844x390', '667x375', '768x1024'].flatMap((size) => [{}, { dealt: true }, { dealt: true, need: 420, least: 420 }].map((moment) => [size, moment] as const))

it.each(TABLES)('keeps the space in play in what a table on %s leaves of the board, %o', (size, moment) => {
  const [width, height] = size.split('x').map(Number)
  const { clear, form } = placesFor(width, height, moment)
  const layout = form === 'laptop' ? 'laptop' : form === 'upright' ? 'portrait' : 'landscape'
  const insets = insetsFor('game', layout, width, height, { ...clear, whole: true })
  const board = height - insets.top - insets.bottom
  if (board < 60) return // the card has all of it
  const whole = defaultView(width, height, insets)
  const close = cramped(width, height, insets)
  const { position } = tileOf('inner', 3)
  const view = close ? closeView(whole, position) : whole
  const framing = frame(view, width, height, close ? insetsForClose(insets, height, 0) : insets)
  const camera = new PerspectiveCamera(FOV, width / height, 0.5, 3000)
  camera.position.copy(viewDirection(view)).multiplyScalar(framing.distance)
  camera.lookAt(0, 0, 0)
  camera.updateMatrixWorld()
  const at = new Vector3(...(close ? [0, 0, 0] as const : position)).project(camera)
  const [x, y] = [((at.x + framing.shiftX + 1) / 2) * width, ((1 - at.y - framing.shiftY) / 2) * height]
  expect(x).toBeGreaterThan(insets.left)
  expect(x).toBeLessThan(width - insets.right)
  expect(y).toBeGreaterThan(insets.top)
  expect(y).toBeLessThan(height - insets.bottom)
})

it('adds nothing for lines or a sheet that folds to edges which a table has said', () => {
  const clear: Insets = { top: 56, right: 0, bottom: 358, left: 0, whole: true }
  expect(insetsForBay(clear, 'game', 'portrait', 100)).toBe(clear)
  expect(insetsForTown(clear, 'portrait', true)).toBe(clear)
  expect(insetsForTown(clear, 'portrait', false)).toEqual(clear)
})

it('lets a hand come close to every side of the house, but never into it', () => {
  // the terrace and the walls on it: a palm may well stand between
  const { min, max } = new Box3(new Vector3(-6.6, -1, -5), new Vector3(6.6, 3, 0.01))
  const centre = new Vector3(...HOUSE_VIEW.centre).sub(new Vector3(...HOUSE_POSITION)).divideScalar(HOUSE_SCALE)
  for (let turn = 0; turn < 360; turn += 5) for (const elevation of [12, 30, 60, 83]) {
    const from = viewDirection({ azimuth: (turn * Math.PI) / 180, elevation: (elevation * Math.PI) / 180 })
    const eye = centre.clone().addScaledVector(from, houseReach(from) / HOUSE_SCALE)
    const clear = eye.x < min.x || eye.x > max.x || eye.y > max.y || eye.z < min.z || eye.z > max.z
    expect(clear, `${turn} ${elevation}`).toBe(true)
    expect(houseReach(from.clone().multiplyScalar(8))).toBeCloseTo(houseReach(from)) // the rig has an arrow as long as the way to the camera
  }
  // from the water it is much nearer than any other look at the board, and nearer than the sides allow
  const ahead = houseReach(viewDirection({ azimuth: 0, elevation: 0.21 }))
  expect(ahead).toBeLessThan(2)
  expect(houseReach(viewDirection({ azimuth: Math.PI / 2, elevation: 0.21 }))).toBeGreaterThan(5)
})
