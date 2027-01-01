import { Color, IcosahedronGeometry, PlaneGeometry } from 'three'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { fromGeometry } from '../../kit/shape'
import { Faces } from '../../kit/building/Faces'
import type { Work } from '../kind'
import { towards } from './measures'

// Hills upon hills, each sprinkled with roofs, and at dusk with lamps: Kigali's best sight.

const WALLS = ['#d9c9a8', '#cfae7c', '#b9805c', '#e0d6c4', '#a9684a']
const ROOFS = ['#a9583f', '#8b6a58', '#7f8a93', '#5f7d8a', '#97503a']

/** Ways to look from the school, in degrees, in which hills show between the blocks and the trees. */
const SEEN = [4, 14, 22, 205, 258, 270, 284, 300]

/** Where the land has houses on it: neither the steepest slopes, nor the green valley floors, nor the dark mountain in the south-west. */
function lived(at: Work['at'], u: number, v: number, bearing: number, away: number) {
  const y = at(u, v)
  const steep = Math.hypot(at(u + 30, v) - y, at(u, v + 30) - y) / 30
  return steep < 0.42 && y > -104 && !(bearing > 218 && bearing < 250 && away > 1500 && away < 4200)
}

export function far(work: Work) {
  const { to, at, whole, detail } = work
  const random = chance(1962)
  // small houses on the hills beyond those that the map has, each a few dots: walls and a roof that overhangs them
  const house = new Faces(() => 0.5)
  for (const [x0, z0, x1, z1] of [[-0.5, 0.5, 0.5, 0.5], [0.5, 0.5, 0.5, -0.5], [0.5, -0.5, -0.5, -0.5], [-0.5, -0.5, -0.5, 0.5]]) house.quad('speck', [x0, -1, z0], [x1, -1, z1], [x1, 1, z1], [x0, 1, z0], '#ffffff')
  const roof = new Faces(() => 0.5)
  for (const side of [1, -1]) roof.quad('speck', [-0.58 * side, 0.95, 0.6 * side], [0.58 * side, 0.95, 0.6 * side], [0.58 * side, 1.5, 0], [-0.58 * side, 1.5, 0], '#ffffff')
  const [walls, roofs]: Stand[][] = [[], []]
  const most = detail.corners ? 4200 : whole ? 2300 : detail.shadows ? 600 : 320
  // in rows along the slope, a few dozen together, with fields and woods between one village and the next
  for (let tries = 0; tries < 900 && walls.length < most; tries++) {
    // the first of them where the views look, and then all round
    const [away, bearing] = tries < 80 ? [900 + random() * (tries % 8 < 3 ? 4300 : 1900), SEEN[tries % SEEN.length] + random() * 9] : [740 + random() ** 1.1 * 3700, random() * 360]
    const [mu, mv] = towards(away, bearing)
    if (!lived(at, mu, mv, bearing, away)) continue
    const fall = Math.atan2(at(mu, mv + 40) - at(mu, mv - 40), at(mu + 40, mv) - at(mu - 40, mv)) // the way the hill climbs
    const [c, s] = [Math.cos(fall), Math.sin(fall)]
    const [rows, along, big] = [3 + Math.floor(random() * 4), 7 + Math.floor(random() * 9), 1 + Math.max(0, away - 1200) / 3400]
    for (let n = 0; n < rows * along && walls.length < most; n++) {
      if (random() < 0.2) continue
      const [up, aside] = [(Math.floor(n / along) - rows / 2) * 27 * big + random() * 6, (n % along - along / 2) * 17 * big + random() * 6]
      const [u, v] = [mu + c * up - s * aside, mv + s * up + c * aside]
      if (!lived(at, u, v, bearing, away)) continue
      const size = 7 + random() * 6
      const stand = { at: [u, at(u, v) + 0.6, v] as const, turn: Math.PI / 2 - fall + (random() - 0.5) * 0.3, size: [size * 1.25 * big, (2 + random() * 1.4) * big, size * 0.8 * big] as const }
      walls.push({ ...stand, colour: new Color(WALLS[n % 5]) })
      roofs.push({ ...stand, colour: new Color(ROOFS[Math.floor(random() * 5)]) })
    }
  }
  for (const [name, faces, stands] of [['walls', house, walls], ['roofs', roof, roofs]] as const) to.crowd(to.shape(`far ${name}`, () => faces.raise()[0].shape), stands, { name: `houses far off ${name}`, frame: 'building', finish: name === 'walls' ? 'farWall' : 'farRoof' })

  // groves along the crests and between the fields: round crowns that run together, each of several trees
  const woods: Stand[] = []
  const clumps = detail.corners ? 170 : whole ? 92 : detail.shadows ? 30 : 15
  for (let i = 0; i < clumps; i++) {
    // two of five stand on the dark mountain in the south-west, which is all forest
    const forest = i % 5 < 2
    const [away, bearing] = forest ? [1700 + random() * 1700, 218 + random() * 33] : [680 + random() ** 1.3 * 3600, random() * 360]
    const [u, v] = towards(away, bearing)
    for (let n = 0; n < 7 + random() * 6; n++) {
      const [a, b] = [u + (random() + random() - 1) * (forest ? 120 : 74), v + (random() + random() - 1) * (forest ? 80 : 40)]
      const wide = (forest ? 20 : 8) + random() * (forest ? 26 : 9)
      woods.push({ at: [a, at(a, b), b], turn: random() * 3, size: [wide, (forest ? 7 : 6) + random() * 6, wide * (0.5 + random() * 0.4)], colour: new Color(forest ? '#566f3d' : '#5f7541').multiplyScalar(0.75 + random() * 0.45) })
    }
  }
  const round = () => { const ball = new IcosahedronGeometry(1, 0); ball.setAttribute('normal', ball.getAttribute('position').clone()); return fromGeometry(ball, ['position', 'normal']) }
  to.crowd(to.shape('far tree', round), woods, { name: 'woods far off', frame: 'building', finish: 'farWall' })

  // their lamps, and those of the streets between them
  const lamps: Stand[] = []
  const TONES = ['#ffb35c', '#ffc98a', '#fff0d8', '#ff9a48', '#ffd7a0'].map((each) => new Color(each))
  const lit = detail.mirror ? 2400 : whole ? 1700 : 700
  for (let i = 0; i < lit * 2 && lamps.length < lit; i++) {
    const [away, bearing] = [420 + random() ** 1.25 * 5200, random() * 360]
    const [u, v] = towards(away, bearing)
    if (!lived(at, u, v, bearing, away)) continue
    lamps.push({ at: [u, at(u, v) + 4 + random() * 3, v], colour: TONES[Math.floor(random() * 5)].clone().multiplyScalar(0.5 + random() * 0.6) })
  }
  // and here and there a road, a string of them up a hill
  for (let road = 0; road < (whole ? 16 : 7); road++) {
    let [away, bearing] = [900 + random() * 2600, random() * 360]
    for (let i = 0; i < 26; i++) {
      const [u, v] = towards(away, bearing)
      if (at(u, v) > -112) lamps.push({ at: [u, at(u, v) + 7, v], colour: TONES[road % 3].clone().multiplyScalar(0.8) })
      away += (road % 2 ? 24 : 12) + random() * 8
      bearing += (road % 3 - 1) * 42 / away * 30 + 0.4
    }
  }
  to.crowd(to.shape('far lamp', () => fromGeometry(new PlaneGeometry(2, 2), ['position'])), lamps, { name: 'lamps far off', frame: 'building', finish: 'points' })
}
