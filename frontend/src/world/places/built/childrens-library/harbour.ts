import { shapeOf, values } from '../../kit/shape'
import type { Work } from '../kind'
import { BANK, BED, EDGE, quay, SEA } from './measures'
import { type At, Solid } from './Solid'

/** The harbour as one wide sheet just over the sea of the map, finest before the quay. */
function sheet({ to, detail }: Work) {
  // where there is a true mirror it lies here as well, as the sea of the map may be lower
  const lines = [-2600, -900, -320, -180, -100, -40, 20, 90, 180, 320, 900, 2600]
  const n = lines.length
  const position = lines.flatMap((v) => lines.flatMap((u) => [u + 60, SEA + 0.06, v - 60]))
  const index = lines.flatMap((_, j) => lines.flatMap((_, i) => (i < n - 1 && j < n - 1 ? [j * n + i, (j + 1) * n + i, j * n + i + 1, j * n + i + 1, (j + 1) * n + i, (j + 1) * n + i + 1] : [])))
  to.add(shapeOf({ position: values(position, 3), normal: values(position.map((_, i) => (i % 3 === 1 ? 1 : 0)), 3) }, index), { name: 'harbour', frame: 'building', finish: detail.mirror ? 'water' : 'lagoon' })
}

const [STONE, WALL] = ['#a7a6a1', '#a19d92']
/** The quay: slabs, the walls that go down into the water, and a timber along their heads. */
export function basin(work: Work) {
  sheet(work)
  const s = new Solid()
  const ne = [quay(EDGE.out, -60), quay(EDGE.out, 60)]
  const cut = (v: number) => ne[0][0] + (ne[1][0] - ne[0][0]) * (v - ne[0][1]) / (ne[1][1] - ne[0][1])
  const corner = ne[0][1] + (EDGE.east - ne[0][0]) * (ne[1][1] - ne[0][1]) / (ne[1][0] - ne[0][0])
  const shore: (readonly [number, number])[] = [[EDGE.west, -320], [EDGE.west, EDGE.north], [cut(EDGE.north), EDGE.north], [EDGE.east, corner], [EDGE.east, EDGE.south], [-250, EDGE.south]]
  const bank: (readonly [number, number])[] = [[-250, BANK.north], [BANK.east, BANK.north], [BANK.east, 330]]
  for (const line of [shore, bank]) for (let i = 0; i + 1 < line.length; i++) {
    const [[a, b], [c, d]] = [line[i], line[i + 1]]
    const long = Math.hypot(c - a, d - b)
    const [p, q] = [(d - b) / long, -(c - a) / long]
    s.sheet('wharf', [[c, BED, d], [a, BED, b], [a, 0.02, b], [c, 0.02, d]], [[long, BED], [0, BED], [0, 0], [long, 0]], WALL)
    // the timber
    const at = (along: number, out: number, y: number): At => [a + (c - a) * along + p * out, y, b + (d - b) * along + q * out]
    s.face('boards', [at(1, 0.14, -0.35), at(0, 0.14, -0.35), at(0, 0.14, 0.2), at(1, 0.14, 0.2)], '#7c654c')
    s.face('boards', [at(1, 0.14, 0.2), at(0, 0.14, 0.2), at(0, -0.3, 0.2), at(1, -0.3, 0.2)], '#8d765a')
    s.face('boards', [at(0, -0.3, 0), at(1, -0.3, 0), at(1, -0.3, 0.2), at(0, -0.3, 0.2)], '#7c654c')
    s.face('boards', [at(0, 0.14, -0.35), at(1, 0.14, -0.35), at(1, 0, -0.35), at(0, 0, -0.35)], '#4a3d30')
  }
  s.raise(work.to, 'own quay', { casts: false })
  const { k } = work
  k.group = 'own paving'
  k.cap('quaySlabs', [[-100, EDGE.north], ...shore.slice(2, 5), [-100, EDGE.south]], 0.02, STONE)
  k.cap('quaySlabs', [[-100, -150], [EDGE.west, -150], [EDGE.west, EDGE.north], [-100, EDGE.north]], 0.02, STONE)
  k.cap('quaySlabs', [[-100, BANK.north], [BANK.east, BANK.north], [BANK.east, BANK.north + 24], [-100, BANK.north + 24]], 0.02, STONE)
}
