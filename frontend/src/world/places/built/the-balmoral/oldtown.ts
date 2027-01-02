import type { Point, Spot } from '../../kit/building/Faces'
import type { Stand } from '../../kit/parts'
import { chance } from '../../kit/random'
import { Mass } from '../../plain/Mass'
import { BRIDGE, SHED } from './measures'
import { dormer, SAND, stack } from './parts'
import type { Site } from './rise'

// The north side of the old town, across the station: tall houses shoulder to shoulder along streets that climb the ridge one over the
// other, with lanes and steps between them, gardens behind and a wooded bank below.

const STONES = ['#8a7f6c', '#8c8271', '#a19480', '#b3a790', '#6f675b', '#8f7f70', '#bcb19c', '#7d7468', '#a08c78']
const [SLATES, WALL] = ['#4b4e56', '#857b6c']
/** A street's north front as a line, where the houses stop for the bridge's road and for two lanes, how many floors they have, and how many more at most. */
const ROWS = [
  { line: [[-326, 190], [-210, 180], [-90, 174], [150, 177]], floors: 5, more: 3 },
  { line: [[-330, 222], [-190, 214], [-60, 208], [150, 211]], floors: 5, more: 2 },
  { line: [[-330, 254], [-170, 247], [150, 246]], floors: 4, more: 4 },
] as const
const LANES = [[27, 54], [-118, -110], [-222, -216]] as const

const along = (line: readonly Spot[], u: number) => {
  const i = Math.max(0, Math.min(line.length - 2, line.findIndex(([at]) => at > u) - 1))
  const [[u0, v0], [u1, v1]] = [line[i], line[i + 1]]
  return v0 + (v1 - v0) * (u - u0) / (u1 - u0)
}

/** A road or a path that lies on the land as it runs, so wide on either side of its line. */
function lane({ k, down }: Site, line: readonly Spot[], half: number, finish: string, colour: string, lift = 0.25) {
  for (let i = 0; i + 1 < line.length; i++) {
    const [[u0, v0], [u1, v1]] = [line[i], line[i + 1]]
    const long = Math.hypot(u1 - u0, v1 - v0)
    const n = Math.max(1, Math.round(long / 12))
    const [p, q] = [-(v1 - v0) / long * half, (u1 - u0) / long * half]
    const at = (t: number, side: number): Point => {
      const [u, v] = [u0 + (u1 - u0) * t + p * side, v0 + (v1 - v0) * t + q * side]
      return [u, Math.max(down(u, v), down(u - p * side, v - q * side)) + lift, v]
    }
    for (let j = 0; j < n; j++) k.quad(finish, at(j / n, 1), at((j + 1) / n, 1), at((j + 1) / n, -1), at(j / n, -1), colour)
  }
}

export function oldTown(site: Site, town: Mass) {
  const { k, down, whole, plant, many, base } = site
  const random = chance(1544)
  const [stacks, dormers, lit]: Stand[][] = [[], [], []]
  k.group = 'own old town'
  for (const { line, floors, more } of ROWS) {
    for (let u = line[0][0] as number; u < 148;) {
      const gap = LANES.find(([a, b]) => u + 7 > a && u < b)
      if (gap) {
        u = gap[1]
        continue
      }
      const next = Math.min(...LANES.map(([a]) => (a > u ? a : Infinity)), 150)
      const wide = next - u < 22 ? next - u : 8.5 + random() * 7
      const [deep, storey] = [11.5 + random() * 2.5, 3.1 + random() * 0.35]
      const front = along(line, u + wide / 2) + (random() - 0.5) * 0.9
      const rear = front + deep
      const foot = Math.min(down(u, front), down(u + wide, front), down(u, rear)) - 1
      const y = Math.max(foot + 1, down(u + wide / 2, front))
      const n = floors + Math.floor(random() * (more + 1))
      const top = y + n * storey + 0.6
      const colour = STONES[Math.floor(random() * STONES.length)]
      const [a, b] = [u, u + wide - 0.06]
      const box: Spot[] = [[a, front], [b, front], [b, rear], [a, rear]]
      box.forEach((p, i) => {
        const long = i % 2 ? deep : wide
        town.wall(p, box[(i + 1) % 4], foot, y, top, colour, [long / Math.max(2, Math.round(long / 2.7)), storey, n, u * 0.37 + i * 2.3 + 400])
      })
      const turned = random() < 0.38 // its gable to the valley, or its eaves
      const roof = turned ? wide * (0.42 + random() * 0.16) : deep * (0.36 + random() * 0.14)
      const [mu, mv] = [(a + b) / 2, (front + rear) / 2]
      if (turned) {
        town.face([[b, top, front], [a, top, front], [mu, top + roof, front]], colour)
        town.face([[a, top, rear], [b, top, rear], [mu, top + roof, rear]], colour)
        k.quad('slate', [a, top, front - 0.2], [a, top, rear], [mu, top + roof, rear], [mu, top + roof, front - 0.2], SLATES)
        k.quad('slate', [b, top, rear], [b, top, front - 0.2], [mu, top + roof, front - 0.2], [mu, top + roof, rear], SLATES)
      } else {
        town.face([[b, top, rear], [b, top, front], [b, top + roof, mv]], colour)
        town.face([[a, top, front], [a, top, rear], [a, top + roof, mv]], colour)
        k.quad('slate', [b, top - 0.1, front - 0.35], [a, top - 0.1, front - 0.35], [a, top + roof, mv], [b, top + roof, mv], SLATES)
        k.quad('slate', [a, top, rear], [b, top, rear], [b, top + roof, mv], [a, top + roof, mv], SLATES)
        if (whole) for (let i = 0, m = Math.max(1, Math.round(wide / 4.6)); i < m; i++) (random() < 0.4 ? lit : dormers).push({ at: [a + (i + 0.5) * wide / m, top + roof * 0.16, front + deep * 0.1], turn: Math.PI, size: 0.95 })
      }
      // chimneys on the walls that two houses share
      for (const at of turned ? [[a + 0.5, mv]] : [[a + 0.5, mv], ...(next - u < 22 ? [[b - 0.5, mv]] : [])]) {
        if (whole && random() < 0.66) continue
        if (whole) stacks.push({ at: [at[0], top + roof - 4, at[1]], size: [0.62, 0.9, 0.62] })
        else k.box(SAND, [at[0] - 0.5, top, at[1] - 1.3], [at[0] + 0.5, top + roof + 1.6, at[1] + 1.3], '#84796a')
      }
      u += wide
    }
  }
  many('dormer', (f) => dormer(f, false), dormers, { casts: false, name: 'own old town dormers' })
  many('lit dormer', (f) => dormer(f, true), lit, { casts: false, name: 'own old town lit dormers' })
  many('stack', (f) => stack(f, false), stacks, { casts: false, name: 'own old town stacks' })

  // the streets before each row, and the one that runs on from the bridge
  for (const [i, { line }] of ROWS.entries()) {
    const before = line.map(([u, v]): Spot => [u, v - 5.4])
    if (!i) lane(site, before, 5.6, 'flags', '#8a877f', 0.16)
    lane(site, before, 3.9, 'tarmac', '#55565a')
  }
  lane(site, [[40.5, BRIDGE.south - 1], [40.5, 300]], 9.6, 'flags', '#8a877f', 0.3)
  lane(site, [[40.5, BRIDGE.south - 1], [40.5, 300]], 6.4, 'tarmac', '#55565a', 0.42)
  for (const u of [-114, -219]) lane(site, [[u, 176], [u, 262]], 2, 'flags', '#8a877f', 0.3)
  // a wall along the foot of the bank, and the trees on it and in the gardens behind the houses
  const wallTop = (u: number) => down(u, 161) + 1.3
  for (let u = SHED.west - 60; u < 148; u += 14) if (u + 14 < 28 || u > 52) k.box(SAND, [u, down(u + 7, 160) - 2.5, 160], [u + 14, wallTop(u + 7), 160.6], WALL)
  const trees: { at: Spot; high: number }[] = []
  for (let u = -318; u < 146; u += whole ? 6.5 : 15) {
    if (u > 20 && u < 62) continue
    trees.push({ at: [u + random() * 4, 148 + random() * 9], high: 6 + random() * 5 })
    if (random() < 0.5) trees.push({ at: [u + random() * 4, along(ROWS[1].line, u) + 16 + random() * 6], high: 7 + random() * 4 })
  }
  plant('broad', trees.map(({ at: [u, v], high }) => ({ at: [u, v], high, y: base + down(u, v) - 0.2 })), 0)
}
