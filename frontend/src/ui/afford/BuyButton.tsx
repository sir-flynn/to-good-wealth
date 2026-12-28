import type { ComponentProps } from 'react'
import { Button } from '../common/Button'
import { TwoLines } from './TwoLines'

interface Props extends ComponentProps<typeof Button> { /** What stands in the way. The button keeps its place and says so, but does nothing. */ lacking?: string | null }

/** Says yes to something with a price. */
export function BuyButton({ lacking, children, ...button }: Props) {
  if (!lacking) return <Button {...button}>{children}</Button>
  return (
    <Button ref={button.ref} aria-disabled="true">
      <TwoLines detail={lacking}>{children}</TwoLines>
    </Button>
  )
}
