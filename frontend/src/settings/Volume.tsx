import styles from './Settings.module.css'

interface Props { label: string; value: number; disabled: boolean; onChange(value: number): void; onRelease?(): void }

export function Volume({ label, value, disabled, onChange, onRelease }: Props) {
  const percent = Math.round(value * 100)
  return (
    <label className={styles.volume}>
      <span className={styles.name}>{label}</span>
      <input
        type="range"
        min={0}
        max={100}
        step={5}
        value={percent}
        disabled={disabled}
        aria-valuetext={`${percent} per cent`}
        style={{ '--filled': `${percent}%` } as React.CSSProperties}
        onChange={(event) => onChange(Number(event.target.value) / 100)}
        onPointerUp={onRelease}
        onKeyUp={onRelease}
      />
      <output>{percent}</output>
    </label>
  )
}
