import { useRef, type ComponentProps } from 'react'
import { useMoreBelow } from '../ui/common/useMoreBelow'
import styles from './Panel.module.css'

type Props = ComponentProps<'section'> & { as?: 'main' | 'section' }

/** A flat panel whose content scrolls beneath its roofline, and fades out where there is more of it. */
export function Panel({ as: Tag = 'section', className = '', children, ...rest }: Props) {
  const content = useRef<HTMLDivElement>(null)
  const more = useMoreBelow(content)
  return (
    <Tag className={`${styles.panel} ${className}`} {...rest}>
      <div ref={content} className={styles.scroll} data-more={more || undefined}>{children}</div>
    </Tag>
  )
}
