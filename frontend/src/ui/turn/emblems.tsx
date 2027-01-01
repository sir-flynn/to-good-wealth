import type { ReactNode } from 'react'

const square = (ground: string, drawn: ReactNode) => <svg viewBox="0 0 200 200" aria-hidden="true"><path d="M0 0H200V200H0Z" fill={ground} />{drawn}</svg>

/** What only the cards dealt before a roll show. The rest is in ui/table/emblems. */
export const GAVEL = square('#53336d', <><path d="M40 156H160V172H40Z" fill="#ffb469" /><path d="M92 98L148 142L138 154L82 110Z" fill="#bc9a66" /><path d="M78 40L124 76L92 118L46 82Z" fill="#f4e9ef" /><path d="M72 32L84 41L44 92L32 83ZM122 70L134 79L94 130L82 121Z" fill="#cdb9d0" /></>)
export const UMBRELLA = square('#53336d', <><path d="M30 106a70 70 0 0 1 140 0Z" fill="#ffb469" /><path d="M77 106C77 70 88 44 100 36C112 44 123 70 123 106Z" fill="#f4e9ef" /><path d="M96 106H104V156a18 18 0 0 1-36 0H76a10 10 0 0 0 20 0Z" fill="#bc9a66" /></>)
export const BANK = square('#53336d', <><path d="M100 36L172 80H28Z" fill="#ffb469" /><path d="M42 92H62V146H42ZM90 92H110V146H90ZM138 92H158V146H138Z" fill="#f4e9ef" /><path d="M28 154H172V170H28Z" fill="#cdb9d0" /></>)
/** The way out of The Grind. */
export const DOOR = square('#53336d', <><path d="M0 154H200V200H0Z" fill="#7a4353" /><circle cx="130" cy="74" r="38" fill="#ffb469" /><path d="M84 154H116L146 200H62Z" fill="#ffb469" /><path d="M30 54H112V154H30Z" fill="#2e1a47" /><path d="M42 54L84 72V176L42 154Z" fill="#f4e9ef" /><path d="M70 108H76V120H70Z" fill="#bc9a66" /></>)
