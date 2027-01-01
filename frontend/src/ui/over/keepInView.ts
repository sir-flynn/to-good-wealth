import type { MouseEvent } from 'react'

/** For a summary: what it opens is scrolled to as far as it has to be, as it may open below what is in view. */
export const keepInView = ({ currentTarget: { parentElement } }: MouseEvent<HTMLElement>) => {
  requestAnimationFrame(() => { if (parentElement?.hasAttribute('open')) parentElement.scrollIntoView({ block: 'nearest' }) }) // it opens once the press is over
}
