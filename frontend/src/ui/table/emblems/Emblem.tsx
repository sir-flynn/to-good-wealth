import { companies } from './companies'
import type { EmblemGroup } from './group'
import { homes } from './homes'
import type { EmblemName } from './names'
import { papers } from './papers'
import { people } from './people'
import { places } from './places'

/** For whatever has no picture of its own: the post that stands at every space. */
const SIGN = <path d="M214 60H226V176H214ZM176 72H252L270 92L252 112H176Z" fill="#ffb469" />

const DRAWN: EmblemGroup = { ...companies, ...homes, ...places, ...people, ...papers, sign: SIGN }

/** The flat picture on a card. `square` shows only the middle of it. It says nothing that the words do not. */
export const Emblem = ({ name, square }: { name: EmblemName; square?: boolean }) => (
  <svg viewBox={square ? '120 0 200 200' : '0 0 440 200'} preserveAspectRatio="xMidYMid slice" aria-hidden="true">
    <path d="M0 0H440V200H0Z" fill="#53336d" />
    {DRAWN[name] ?? SIGN}
  </svg>
)
