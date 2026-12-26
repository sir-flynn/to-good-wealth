import type { ComponentProps } from 'react'
import styles from './Panel.module.css'

type Props = ComponentProps<'section'> & { as?: 'main' | 'section' }

/** A flat panel whose content scrolls beneath its roofline. */
export function Panel({ as: Tag = 'section', className = '', children, ...rest }: Props) {
  return (
    <Tag className={`${styles.panel} ${className}`} {...rest}>
      <div className={styles.scroll}>{children}</div>
    </Tag>
  )
}
