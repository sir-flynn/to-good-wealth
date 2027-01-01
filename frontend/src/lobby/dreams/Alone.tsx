import { useEffect, useRef } from 'react'
import type { Dream } from '../../net/protocol'
import { SeeWhere } from '../../scene/world/SeeWhere'
import { lookAlone } from '../../scene/store'
import { Button } from '../../ui/common/Button'
import styles from './Alone.module.css'

interface Props { dream: Dream | undefined }

/** What is left of the lobby while the papers are folded away and somebody looks at the model of a dream: its name, and the way back. */
export function Alone({ dream }: Props) {
  const back = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    back.current?.focus({ preventScroll: true })
    const press = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.repeat || document.querySelector('dialog[open]')) return
      event.preventDefault()
      lookAlone(false)
    }
    addEventListener('keydown', press)
    return () => removeEventListener('keydown', press)
  }, [])
  return (
    <aside className={styles.bar} data-on="paper" aria-label="The model of this dream">
      <p role="status" className={styles.words}>
        <strong>{dream?.name}</strong>
        <span>Drag to turn it, and scroll or pinch to come closer.<span className={styles.keys}> The arrow keys, + and − do the same.</span></span>
      </p>
      <div className={styles.ways}>
        <Button ref={back} primary onClick={() => lookAlone(false)}>Back to your choices</Button>
        {dream && <SeeWhere placeId={dream.id} words="See the real place" way="alone" />}
      </div>
    </aside>
  )
}
