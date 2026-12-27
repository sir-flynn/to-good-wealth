import { Vector3 } from 'three'
import { finish, PATTERN } from '../../sculpt/finish'
import type { Finish } from '../../sculpt/finish'
import { leaf, limb } from '../../sculpt/organic'
import { agaveLeaf, bark, oliveLeaf, palmLeaf } from '../../sculpt/palette'
import type { Random } from '../../sculpt/random'
import type { Sculptor } from '../../sculpt/Sculptor'

const GOLDEN_ANGLE = 2.399
const dryLeaf = finish('#8d7468', 0.9, { pattern: PATTERN.leaf })
const grassBlade = finish('#a59a86', 0.85)
const cactusRib = finish('#6f7a5e', 0.8)
const cactusSpines = finish('#bfa982', 0.8)
export type PlantDetail = 'low' | 'high'

const direction = (yaw: number, pitch: number) =>
  new Vector3(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))

/** A tall fan of arching fronds with real leaflets, so no cut-out texture is needed. */
export function palm(s: Sculptor, root: Vector3, height: number, detail: PlantDetail, random: Random): void {
  const high = detail === 'high'
  const lean = (random() - 0.5) * 0.12 * height
  const crown = root.clone().add(new Vector3(lean, height, lean * 0.4))
  const steps = high ? 6 : 3
  const trunk = (t: number) => root.clone().lerp(crown, t).add(new Vector3(-lean * 0.8 * t * (1 - t), 0, 0))
  // slimmest halfway up: a swollen foot, and the bases of old fronds packed under the crown
  const girth = (t: number) => (0.034 + 0.02 * (1 - t) ** 6 + 0.016 * t ** 8) * (height / 3)
  const sides = high ? 7 : 5
  for (let i = 0; i < steps; i++) limb(s, trunk(i / steps), trunk((i + 1) / steps), girth(i / steps), girth((i + 1) / steps), sides, bark)
  // a skirt of last year's fronds, hanging dry against the trunk
  const dry = high ? 12 : 5
  for (let i = 0; i < dry; i++) {
    const out = direction(i * GOLDEN_ANGLE, 0)
    const from = trunk(0.985).addScaledVector(out, girth(1))
    const tip = trunk(0.9 - 0.05 * (i % 3)).addScaledVector(out, height * 0.035)
    leaf(s, from, tip, height * 0.028, dryLeaf)
  }
  const fronds = high ? 18 : 12
  const pairs = high ? 13 : 7
  for (let i = 0; i < fronds; i++) {
    const yaw = i * GOLDEN_ANGLE
    const pitch = 1.2 - (i / fronds) * 1.6
    const length = (0.3 + random() * 0.05) * height
    const out = direction(yaw, 0)
    const spine = (t: number) => {
      const r = t * length
      return crown.clone()
        .addScaledVector(out, Math.cos(pitch) * r * (1 - 0.15 * t))
        .add(new Vector3(0, Math.sin(pitch) * r - 0.62 * t * t * length, 0))
    }
    const across = new Vector3(out.z, 0, -out.x)
    leaf(s, spine(0), spine(0.5), 0.02 * height, palmLeaf)
    for (let k = 1; k <= pairs; k++) {
      const t = k / pairs
      const reach = length * 0.3 * Math.sin(Math.PI * Math.min(1, 0.16 + t * 0.78)) ** 0.7
      const from = spine(t * 0.96)
      const ahead = spine(Math.min(1, t * 0.96 + 0.05)).sub(spine(t * 0.96)).normalize()
      for (const side of [-1, 1]) {
        const tip = from.clone().addScaledVector(across, side * reach * 0.8).addScaledVector(ahead, reach * 0.65)
        tip.y -= reach * 0.45
        leaf(s, from, tip, length / pairs * (high ? 0.62 : 0.9), palmLeaf)
      }
    }
  }
}

/** A rosette of stiff pointed leaves: agave, yucca and the tufts of a Joshua tree. */
export function rosette(s: Sculptor, centre: Vector3, radius: number, count: number, finish: Finish = agaveLeaf, lowest = 0.05): void {
  for (let i = 0; i < count; i++) {
    const pitch = lowest + (1.45 - lowest) * (1 - i / count)
    const tip = centre.clone().addScaledVector(direction(i * GOLDEN_ANGLE, pitch), radius * (0.8 + 0.2 * Math.sin(i * 7)))
    leaf(s, centre, tip, radius * 0.24, finish)
  }
}

/** A gnarled olive: twisting limbs under a loose cloud of small leaves. */
export function olive(s: Sculptor, root: Vector3, height: number, leaves: number, random: Random): void {
  const fork = root.clone().add(new Vector3(height * 0.04, height * 0.32, 0))
  limb(s, root, fork, height * 0.075, height * 0.05, 6, bark)
  const clumps = Array.from({ length: 6 }, (_, i) => {
    const out = direction((i / 6) * Math.PI * 2 + random(), 0.75 + random() * 0.4)
    const end = fork.clone().addScaledVector(out, height * (0.34 + random() * 0.12))
    limb(s, fork, end, height * 0.035, height * 0.012, 4, bark)
    return end
  })
  for (let i = 0; i < leaves; i++) {
    const out = direction(i * GOLDEN_ANGLE, Math.asin(1 - 1.7 * random()))
    const from = clumps[i % clumps.length].clone().addScaledVector(out, height * (0.05 + random() * 0.15))
    const tip = from.clone().addScaledVector(out, height * 0.065).add(new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).multiplyScalar(height * 0.05))
    leaf(s, from, tip, height * 0.042, oliveLeaf)
  }
}

/** A Joshua tree: a forked trunk, each arm ending in a spiky tuft. */
export function joshuaTree(s: Sculptor, root: Vector3, height: number, spikes: number, random: Random): void {
  const grow = (from: Vector3, heading: Vector3, length: number, radius: number, depth: number) => {
    const end = from.clone().addScaledVector(heading, length)
    limb(s, from, end, radius, radius * 0.8, 5, bark)
    if (depth === 0) {
      rosette(s, end, height * 0.17, spikes, agaveLeaf, -0.7)
      return
    }
    const yaw = random() * Math.PI * 2
    for (let i = 0; i < 2; i++) {
      const bend = direction(yaw + i * Math.PI + random() * 0.6, 0.35).multiplyScalar(0.75)
      grow(end, heading.clone().add(bend).normalize(), length * 0.68, radius * 0.75, depth - 1)
    }
  }
  grow(root, new Vector3(0.06, 1, 0.04).normalize(), height * 0.4, height * 0.05, 2)
}

/** A clump of desert grass: fine blades that spray up and fall outwards. */
export function grassTuft(s: Sculptor, root: Vector3, height: number, blades: number, random: Random): void {
  for (let i = 0; i < blades; i++) {
    const out = direction(i * GOLDEN_ANGLE, 0)
    const spread = height * (0.12 + 0.62 * Math.sqrt((i + 0.5) / blades))
    const bend = root.clone().addScaledVector(out, spread * 0.4)
    bend.y += height * (0.62 + random() * 0.2)
    const tip = root.clone().addScaledVector(out, spread)
    tip.y += height * (1.05 - (0.55 * i) / blades) * (0.85 + random() * 0.15)
    leaf(s, root, bend, height * 0.05, grassBlade)
    leaf(s, bend.lerp(root, 0.12), tip, height * 0.045, grassBlade)
  }
}

/** A golden barrel cactus: a squat ball of deep ribs, their edges pale with spines. */
export function barrelCactus(s: Sculptor, root: Vector3, radius: number, detail: PlantDetail): void {
  const ribs = detail === 'high' ? 11 : 5
  const rings = detail === 'high' ? 5 : 2
  const around = ribs * 2
  const ids = Array.from({ length: rings + 1 }, (_, j) => Array.from({ length: around }, (_, i) => {
    const rise = -0.7 + (j / rings) * (Math.PI / 2 + 0.7)
    const edge = i % 2 === 0
    const out = direction((i / around) * Math.PI * 2, rise)
    const reach = radius * (edge ? 1 : 0.8)
    const at = root.clone().add(new Vector3(out.x * reach, (out.y + 0.6) * radius, out.z * reach))
    return s.vertex(at, out, edge ? cactusSpines : cactusRib)
  }))
  for (let j = 0; j < rings; j++) {
    for (let i = 0; i < around; i++) {
      const next = (i + 1) % around
      s.quad(ids[j][i], ids[j][next], ids[j + 1][next], ids[j + 1][i])
    }
  }
}
