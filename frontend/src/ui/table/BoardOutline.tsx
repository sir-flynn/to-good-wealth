import { tileOf } from '../../scene/layout'
import { ringCount } from '../../scene/spaces'
import type { PublicPlayer } from './public'
import styles from './BoardOutline.module.css'

const [WIDTH, HEIGHT] = [400, 220]
const AWAY = 16 // from the board to the eye, so that what is further off is smaller

/** Where a point of the board is in the picture. */
function seen(x: number, z: number): [number, number] {
  const near = AWAY / (AWAY - z)
  return [WIDTH / 2 + x * 21 * near, 92 + z * 15 * near]
}

const SPACES = (['outer', 'inner'] as const).flatMap((ring) => Array.from({ length: ringCount(ring) }, (_, pos) => {
  const { position: [x, , z] } = tileOf(ring, pos)
  return [[-0.45, -0.45], [0.45, -0.45], [0.45, 0.45], [-0.45, 0.45]].map(([dx, dz]) => seen(x + dx, z + dz).map((n) => n.toFixed(1)).join(' ')).join('L')
})).map((corners) => `M${corners}Z`).join('')

/** The board in lines, with everybody's piece where it stands, for when there is no picture of it. */
export function BoardOutline({ players }: { players: PublicPlayer[] }) {
  return (
    <svg className={styles.outline} viewBox={`0 0 ${WIDTH} ${HEIGHT}`} role="img" aria-label="The board, without its picture">
      <path d={SPACES} />
      {players.map(({ id, colour, ring, pos }, i) => {
        const { position: [x, , z] } = tileOf(ring, pos)
        const [left, foot] = seen(x, z)
        return <rect key={id} x={left - 6 + (i % 3) * 3} y={foot - 13} width="9" height="13" fill={colour} />
      })}
    </svg>
  )
}
