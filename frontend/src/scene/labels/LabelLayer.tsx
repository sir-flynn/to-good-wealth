import { useCallback, useLayoutEffect } from 'react'
import { audio } from '../../audio'
import { TOWN_BAR } from '../town/guide'
import { labelElements, useLabels } from './anchors'
import styles from './labels.module.css'

/** Sits over the canvas and holds the text of every label in the scene. */
export function LabelLayer() {
  const labels = useLabels()
  const pressed = Object.values(labels).filter(({ press }) => press).map(({ title }) => title)
  // what is pointed at says its name too, which in the whole bay is there already
  return Object.entries(labels).map(([id, { title, press }]) => (press ? <LabelButton key={id} id={id} /> : !pressed.includes(title) && <LabelBox key={id} id={id} />))
}

const useRegister = (id: string) => useCallback((element: HTMLElement | null) => {
  if (element) labelElements.set(id, element)
  else labelElements.delete(id)
}, [id])

/** The names of the bay go with it, so a keyboard that went by one of them goes on with the way back. */
function LabelButton({ id }: { id: string }) {
  const label = useLabels(s => s[id])
  const register = useRegister(id)
  useLayoutEffect(() => () => {
    if (document.activeElement !== labelElements.get(id)) return
    setTimeout(() => { if (document.activeElement === document.body) document.querySelector<HTMLElement>(`#${TOWN_BAR} button, main [role='status'] button`)?.focus({ preventScroll: true }) })
  }, [id])
  if (!label) return null
  return (
    <button ref={register} type="button" className={`${styles.label} ${styles.button}`} onClick={() => { audio.play('ui-click'); label.press?.() }}>
      <strong>{label.title}</strong>
      {label.more && <span>{label.more}</span>}
    </button>
  )
}

function LabelBox({ id }: { id: string }) {
  const label = useLabels(s => s[id])
  const register = useRegister(id)
  if (!label) return null
  return (
    <div ref={register} className={label.lit ? `${styles.label} ${styles.lit}` : styles.label}>
      <strong>{label.title}</strong>
      {label.more && <span>{label.more}</span>}
    </div>
  )
}
