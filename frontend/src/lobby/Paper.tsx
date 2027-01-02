import type { ComponentProps } from 'react'
import more from '../ui/common/more.module.css'
import styles from './Paper.module.css'

/** A paper on the table. What does not fit scrolls, and its edge says that there is more. */
export function Paper({ className = '', children, ...rest }: ComponentProps<'section'>) {
  return (
    <section className={`${styles.paper} ${className}`} data-on="paper" {...rest}>
      <div className={`${styles.scroll} ${more.more}`}>{children}</div>
    </section>
  )
}
