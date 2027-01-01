import { useRef, type ComponentProps } from 'react'
import { useMoreBelow } from '../ui/common/useMoreBelow'
import styles from './Paper.module.css'

/** A paper on the table. What does not fit scrolls, and fades out where there is more of it. */
export function Paper({ className = '', children, ...rest }: ComponentProps<'section'>) {
  const content = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(content)
  return (
    <section className={`${styles.paper} ${className}`} data-on="paper" {...rest}>
      <div ref={content} className={styles.scroll} data-more={more || undefined}>{children}</div>
    </section>
  )
}
