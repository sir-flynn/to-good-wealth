import { BufferAttribute, type BufferGeometry } from 'three'
import { atOnce, bake, type Room } from './bake'
import { groundFloor, kitchen, LOW, WELL } from './ground'
import { outdoors } from './outdoors'
import { ROOMS, type RoomName } from './names'
import { type Making, type Part, Setting } from './setting'
import { bath, bedroom, landing, SPANS, study, UP, younger } from './upstairs'

/** What is made of one part: what stands behind glass, what stands outside and throws a shadow, and the glass of both. */
export interface RoomsGeometry { inside: BufferGeometry | null; outside: BufferGeometry | null; glass: BufferGeometry | null }

const only = (name: RoomName) => () => ROOMS.indexOf(name)
/** The living room, the dining table and the hall are one space, and the light of one fades into the next. */
const alongTheGlass = (x: number) => Math.min(1, Math.max(0, (x + 0.55) / 0.5)) + Math.min(1, Math.max(0, (x - 1.25) / 0.4))

/** The skylights, where roof.ts has them. */
const ROOF_LIGHT = [-4.56, -2.31, 0.16, -2.04, 2.7] as const
const WING_LIGHT = [3.36, -4.04, 4.44, -3.46, 1.56] as const

const upstairs = (span: readonly [number, number], glazed: number[], back = UP.back) => ({ bounds: [span[0], UP.floor, back, span[1], UP.ceiling, UP.front], glazed, eaves: 0.83, skylight: ROOF_LIGHT })
const [LEFT, RIGHT, FRONT] = [0, 3, 5]

const INSIDE: { furnish: (r: Setting) => void; room: Room }[] = [
  { furnish: groundFloor, room: { bounds: [-2.6, LOW.floor, LOW.back, 2.33, LOW.ceiling, LOW.front], glazed: [FRONT], eaves: 1.2, zone: alongTheGlass, bounce: [0.42, 0.34, 0.27] } },
  { furnish: kitchen, room: { bounds: [3, LOW.floor, LOW.back, 5.7, LOW.ceiling, -2.12], glazed: [FRONT, RIGHT], eaves: 0.85, skylight: WING_LIGHT, zone: only('kitchen'), bounce: [0.42, 0.35, 0.29] } },
  { furnish: bath, room: { ...upstairs(SPANS.bath, [FRONT, LEFT]), lets: 0.7, zone: only('bath'), bounce: [0.42, 0.34, 0.28] } },
  { furnish: bedroom, room: { ...upstairs(SPANS.bedroom, [FRONT]), zone: only('bedroom'), bounce: [0.42, 0.32, 0.25] } },
  { furnish: study, room: { ...upstairs(SPANS.study, [FRONT]), zone: only('study'), bounce: [0.32, 0.33, 0.24] } },
  { furnish: landing, room: { ...upstairs(SPANS.landing, [FRONT], WELL.z[0]), zone: only('landing'), bounce: [0.42, 0.34, 0.27] } },
  { furnish: younger, room: { ...upstairs(SPANS.younger, [FRONT], -3.56), zone: only('younger'), bounce: [0.36, 0.34, 0.33] } },
]
const OUTSIDE: Room = { bounds: null, glazed: [], zone: only('terrace'), bounce: [0.15, 0.12, 0.1] }

/** How much a floor of honed stone or oiled oak mirrors: only what lies flat at the height of a floor. */
const polish = (y: number, up: number) => (up > 0.99 && (Math.abs(y - LOW.floor - 0.004) < 0.001 || Math.abs(y - UP.floor - 0.004) < 0.001) ? (y < 1 ? 1 : 0.6) : 0)

/** Joins what was made for each room into one geometry, in the smallest numbers that hold it. */
function join(parts: readonly BufferGeometry[]): BufferGeometry | null {
  const filled = parts.filter((part) => part.index!.count > 0)
  if (!filled.length) return null
  const [joined, count] = [filled[0].clone(), filled.reduce((sum, part) => sum + part.getAttribute('position').count, 0)]
  const gather = <T extends Float32Array | Int8Array | Uint8Array>(name: string, size: number, into: T, normalized: boolean, change = (value: number, _k: number) => value) => {
    let at = 0
    for (const part of filled) {
      const from = part.getAttribute(name)
      const [values, step] = [from.array, from.itemSize]
      for (let i = 0; i < from.count; i++) for (let k = 0; k < size; k++) into[at++] = k < step ? change(values[i * step + k], k) : 0
    }
    joined.setAttribute(name, new BufferAttribute(into, size, normalized))
  }
  gather('position', 3, new Float32Array(count * 3), false)
  gather('color', 3, new Float32Array(count * 3), false)
  if (filled[0].getAttribute('light')) {
    gather('normal', 4, new Int8Array(count * 4), true, (value) => Math.round(value * 127))
    gather('surface', 4, new Uint8Array(count * 4), false, (value, k) => Math.round(value * PACKED[k]))
    gather('light', 4, new Uint8Array(count * 4), true)
    gather('place', 4, new Uint8Array(count * 4), false)
    gather('day', 4, new Uint8Array(count * 4), true)
  } else {
    gather('normal', 3, new Float32Array(count * 3), false)
    gather('surface', 4, new Float32Array(count * 4), false)
  }
  const index = new Uint32Array(filled.reduce((sum, part) => sum + part.index!.count, 0))
  let [at, first] = [0, 0]
  for (const part of filled) {
    for (const corner of part.index!.array) index[at++] = corner + first
    first += part.getAttribute('position').count
  }
  joined.setIndex(new BufferAttribute(index, 1))
  joined.computeBoundingSphere()
  return joined
}
/** Roughness, metalness, glow and pattern, as steps in a byte: see roomsMaterial.ts, which takes them apart again. */
const PACKED = [255, 255, 50, 1]

function* lit(setting: Setting, room: Room, making: Making): Generator<void, BufferGeometry> {
  const geometry = setting.solid.build()
  const { light, place, day } = yield* bake(geometry, setting, room, making, polish)
  geometry.setAttribute('light', new BufferAttribute(light, 4))
  geometry.setAttribute('place', new BufferAttribute(place, 4))
  geometry.setAttribute('day', new BufferAttribute(day, 4))
  return geometry
}

/** Furnishes the house and works out its light. It takes a second or so, so it belongs in a worker, which may do something else between two pieces of it. */
export function* roomsInPieces(making: Making, part: Part): Generator<void, RoomsGeometry> {
  const rooms: { solid: BufferGeometry; glass: BufferGeometry }[] = []
  for (const { furnish, room } of INSIDE) {
    yield
    const setting = new Setting(making, part)
    furnish(setting)
    rooms.push({ solid: yield* lit(setting, room, making), glass: setting.glass.build() })
  }
  yield
  const terrace = new Setting(making, part)
  outdoors(terrace)
  const outside = yield* lit(terrace, OUTSIDE, making)
  return {
    inside: join(rooms.map(({ solid }) => solid)),
    outside: join([outside]),
    glass: join([...rooms.map(({ glass }) => glass), terrace.glass.build()]),
  }
}

/** The same, all at once. */
export const buildRooms = (making: Making, part: Part): RoomsGeometry => atOnce(roomsInPieces(making, part))
