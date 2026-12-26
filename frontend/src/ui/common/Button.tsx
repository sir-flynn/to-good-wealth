import type { ButtonHTMLAttributes } from 'react'
import { audio } from '../../audio'

interface Props extends ButtonHTMLAttributes<HTMLButtonElement> {
  primary?: boolean
  cue?: string
}

/** The standard button, with its interface sound. */
export function Button({ primary, cue = 'ui-click', className = '', onClick, ...rest }: Props) {
  return (
    <button
      type="button"
      className={`button ${primary ? 'button-primary' : ''} ${className}`}
      onClick={(event) => {
        audio.play(cue)
        onClick?.(event)
      }}
      {...rest}
    />
  )
}
