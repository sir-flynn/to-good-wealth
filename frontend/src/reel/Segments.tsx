import styles from './Reel.module.css'

/** One for each scene, filling as it plays. */
export function Segments({ total, scene, progress }: { total: number; scene: number; progress: number }) {
  return (
    <div className={styles.segments} role="img" aria-label={`Part ${scene + 1} of ${total}`}>
      {Array.from({ length: total }, (_, i) => (
        <span key={i}><span style={{ scale: `${i < scene ? 1 : i === scene ? progress : 0} 1` }} /></span>
      ))}
    </div>
  )
}
