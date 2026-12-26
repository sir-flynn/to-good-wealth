import { useCallback } from 'react'
import { labelElements, useLabels } from './anchors'
import styles from './labels.module.css'

/** Sits over the canvas and holds the text of every label in the scene. */
export function LabelLayer() {
  const labels = useLabels()
  return Object.keys(labels).map(id => <LabelBox key={id} id={id} />)
}

function LabelBox({ id }: { id: string }) {
  const label = useLabels(s => s[id])
  const register = useCallback((element: HTMLDivElement | null) => {
    if (element) labelElements.set(id, element)
    else labelElements.delete(id)
  }, [id])
  if (!label) return null
  return (
    <div ref={register} className={label.lit ? `${styles.label} ${styles.lit}` : styles.label}>
      <strong>{label.title}</strong>
      {label.more && <span>{label.more}</span>}
    </div>
  )
}
