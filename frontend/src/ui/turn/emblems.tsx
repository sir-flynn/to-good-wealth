import type { ReactNode } from 'react'

export const emblem = (drawn: ReactNode) => <svg viewBox="0 0 200 200" aria-hidden="true"><path d="M0 0H200V200H0Z" fill="#53336d" />{drawn}</svg>

/** What only the cards dealt before a roll show. The rest is in ui/table/emblems. */
export const GAVEL = emblem(<><path d="M40 156H160V172H40Z" fill="#ffb469" /><path d="M92 98L148 142L138 154L82 110Z" fill="#bc9a66" /><path d="M78 40L124 76L92 118L46 82Z" fill="#f4e9ef" /><path d="M72 32L84 41L44 92L32 83ZM122 70L134 79L94 130L82 121Z" fill="#cdb9d0" /></>)
