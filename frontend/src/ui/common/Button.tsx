import type { ButtonHTMLAttributes, Ref } from 'react'
import { audio } from '../../audio'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  primary?: boolean
  cue?: string
  ref?: Ref<HTMLButtonElement>
}

/** The standard button, with its interface sound. One that is `aria-disabled` can still be found and read, but not used. */
export function Button({ primary, cue = 'ui-click', className = '', onClick, ...rest }: Props) {
  return (
    <button
      type="button"
      className={`button ${primary ? 'button-primary' : ''} ${className}`}
      onClick={(event) => {
        if (rest['aria-disabled']) return
        audio.play(cue)
        onClick?.(event)
      }}
      {...rest}
    />
  )
}
