import { Vector3 } from 'three'
import type { Detail } from '../../materials/solid'
import { finish } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'
import { LEVEL, onIsland } from './land'

const crowns = [finish('#4f5f4c', 0.95), finish('#5f6f52', 0.95), finish('#6f7c58', 0.95)]
const SIDES = 5
/** Trees stand in thickets of this many. */
const THICKET = 6
/** Forest gives way to grass and bare rock above this height. */
const TREE_LINE = 0.5

/** One rounded crown of trees, open underneath where it sits in the slope. */
function crown(s: Sculptor, foot: Vector3, size: number, finish: Finish, random: Random): void {
  const [turn, squat] = [random() * Math.PI, 0.7 + 0.35 * random()]
  const point = (i: number, out: number, up: number) => {
    const a = turn + (i / SIDES) * Math.PI * 2
    const lump = 1 + 0.18 * Math.sin(i * 2.4 + turn * 5)
    const lift = new Vector3(Math.sin(a) * out * lump, up * squat, Math.cos(a) * out * lump)
    return s.vertex(foot.clone().addScaledVector(lift, size), lift.clone().setY(up * 1.2 + 0.15).normalize(), finish)
  }
  const rings = [[1, -0.3], [0.8, 0.62]].map(([out, up]) => Array.from({ length: SIDES }, (_, i) => point(i, out, up)))
  const top = s.vertex(foot.clone().setY(foot.y + size * 1.05 * squat), new Vector3(0, 1, 0), finish)
  for (let i = 0; i < SIDES; i++) {
    const next = (i + 1) % SIDES
    s.quad(rings[0][i], rings[0][next], rings[1][next], rings[1][i])
    s.triangle(rings[1][i], rings[1][next], top)
  }
}

/** Forest over the green skirt of the island: close and tall by the shore and at the back, thinning out towards the rock. */
export function forest(s: Sculptor, detail: Detail, random: Random): void {
  const thickets = detail === 'high' ? 31 : 4
  for (let grown = 0, tries = 0; grown < thickets && tries < thickets * 40; tries++) {
    const [turn, far] = [random() * Math.PI * 2, 0.34 + 0.54 * Math.sqrt(random())]
    const climb = (onIsland(turn, far).y - LEVEL) / (TREE_LINE - LEVEL)
    const back = 0.5 - 0.5 * Math.sin(turn)
    if (climb > 1 || random() > (1 - climb) * (0.45 + 0.55 * back) + 0.1) continue
    for (let i = 0; i < THICKET; i++) {
      const foot = onIsland(turn + (random() - 0.5) * 0.3, Math.min(0.92, far + (random() - 0.5) * 0.2))
      if (foot.y < TREE_LINE) crown(s, foot, (0.052 - 0.022 * climb) * (0.7 + 0.6 * random()), crowns[Math.floor(random() * crowns.length)], random)
    }
    grown++
  }
}
