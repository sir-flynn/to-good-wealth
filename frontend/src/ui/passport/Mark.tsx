import type { ReactNode } from 'react'
import type { Stamp } from '../../net/protocol'

export type MarkName = 'plate' | 'bell' | 'glass' | 'mask' | 'anchor' | 'plane' | 'bag' | 'arch' | 'jar' | 'clock' | 'globe'

/** Cut out of a mark, down to the paper. */
const CUT = 'var(--ground)'

/** What is printed in a stamp, in 40 by 40 and in its own ink. */
const MARKS: Record<MarkName, ReactNode> = {
  plate: <><circle cx="25" cy="20" r="13" /><circle cx="25" cy="20" r="8" fill={CUT} /><path d="M1 6h2v8h2V6h2v8h2V6h2v11H7.500v18h-3V17H1z" /></>,
  bell: <path d="M5 29a15 15 0 0 1 30 0zM1 31h38v4H1zM18.500 9h3v5h-3zM15 6h10v3H15z" />,
  glass: <><path d="M10 12h20l-3 25H13zM21 12 26 1l3 1.500-4 9.500z" /><path d="M13.200 18h13.600l-.5 4H13.700z" fill={CUT} /></>,
  mask: <><path d="M3 6c11 4 23 4 34 0v13c0 9-8 16-17 18C11 35 3 28 3 19z" /><path d="M9 16c3-3 6-3 8 0-2 3-6 3-8 0zM23 16c2-3 5-3 8 0-2 3-6 3-8 0zM12 25c5 4 11 4 16 0-3 7-13 7-16 0z" fill={CUT} /></>,
  anchor: <><circle cx="20" cy="7" r="5.500" /><circle cx="20" cy="7" r="2" fill={CUT} /><path d="M18 11h4v4h7v4h-7v13c6-1 9-4 10-9l-4 1 5-7 5 8-3-.500c-1 8-7 12.500-15 13.500C12 37 6 32.500 5 24.500L2 25l5-8 5 7-4-1c1 5 4 8 10 9V19h-7v-4h7z" /></>,
  plane: <path d="M20 2c2 0 3 3 3 6v8l14 9v4l-14-4v7l4 4v2l-7-2-7 2v-2l4-4v-7L3 29v-4l14-9V8c0-3 1-6 3-6z" />,
  bag: <path d="M7 13h26l3 24H4zM12 13c0-14 16-14 16 0h-3.500c0-9.500-9-9.500-9 0z" />,
  arch: <path d="M5 37V17C5-1 35-1 35 17v20h-9V19c0-8-12-8-12 0v18zM2 35h15v3H2zM23 35h15v3H23z" />,
  jar: <><path d="M9 9h22v4H9zM7 15h26v22H7z" /><circle cx="20" cy="27" r="6" fill={CUT} /><circle cx="20" cy="3.500" r="3.500" /></>,
  clock: <g fill="none" stroke="currentColor" strokeWidth="4"><circle cx="20" cy="20" r="16" /><path d="M20 10v10h9" /></g>,
  globe: <g fill="none" stroke="currentColor" strokeWidth="3"><circle cx="20" cy="20" r="17" /><path d="M3 20h34M20 3c-10 9-10 25 0 34M20 3c10 9 10 25 0 34" /></g>,
}

const PLACES = { restaurant: 'plate', hotel: 'bell', bar: 'glass', club: 'mask', harbour: 'anchor', airfield: 'plane', store: 'bag', landmark: 'arch' } as const
/** What is no place has only its words, as the server has them in craze.go, constants.go and company.go. */
const DEEDS: Record<string, MarkName> = { 'Gave back': 'jar', 'Founded a good cause': 'jar', 'Fifteen minutes': 'clock', 'Rang the bell': 'bell' }

export const markOf = ({ category, name }: Stamp): MarkName => (category ? PLACES[category] : Object.hasOwn(DEEDS, name) ? DEEDS[name] : 'globe')

export const Mark = ({ name }: { name: MarkName }) => <svg aria-hidden="true" viewBox="0 0 40 40" fill="currentColor">{MARKS[name]}</svg>
