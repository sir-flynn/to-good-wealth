import styles from './Dice.module.css'

const PIPS: Record<number, [number, number][]> = {
  1: [[2, 2]],
  2: [[1, 1], [3, 3]],
  3: [[1, 1], [2, 2], [3, 3]],
  4: [[1, 1], [1, 3], [3, 1], [3, 3]],
  5: [[1, 1], [1, 3], [2, 2], [3, 1], [3, 3]],
  6: [[1, 1], [1, 2], [1, 3], [3, 1], [3, 2], [3, 3]],
}

export function Dice({ values }: { values: number[] }) {
  return (
    <div className={styles.dice} role="img" aria-label={`Dice: ${values.join(', ')}`}>
      {values.map((value, i) => (
        <svg key={i} viewBox="0 0 40 40" width="44" height="44" aria-hidden="true">
          <rect width="40" height="40" fill="var(--plaster)" />
          {PIPS[value]?.map(([x, y]) => <circle key={`${x}${y}`} cx={x * 10} cy={y * 10} r="3.6" fill="var(--dusk)" />)}
        </svg>
      ))}
    </div>
  )
}
