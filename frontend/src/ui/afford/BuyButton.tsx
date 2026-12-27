import type { ComponentProps } from 'react'
import { Button } from '../common/Button'
import styles from './BuyButton.module.css'

interface Props extends ComponentProps<typeof Button> { /** What stands in the way. The button keeps its place and says so, but does nothing. */ lacking?: string | null }

/** Says yes to something with a price. */
export function BuyButton({ lacking, children, ...button }: Props) {
  if (!lacking) return <Button {...button}>{children}</Button>
  return (
    <Button ref={button.ref} aria-disabled="true">
      <span>{children}<span className={styles.lacking}><span className={styles.pause}>, </span>{lacking}</span></span>
    </Button>
  )
}
