import { TO_GOOD, WEALTH } from './logoPaths'

interface Props {
  variant: 'full' | 'mark'
  className?: string
}

/** House and sun. Draws in the text colour with a lamplit sun, so it belongs on dusk. */
export function Logo({ variant, className }: Props) {
  if (variant === 'mark') {
    return (
      <svg role="img" aria-label="To Good Wealth" viewBox="3 5 26 24" className={className}>
        <path d="M17.39 18A7 7 0 1 1 24.61 18Z" fill="var(--lamplight)" />
        <path d="M3 8H23V11H12V18H29V21H3Z" fill="currentColor" />
        <path d="M15 23H27V25H15ZM18 27H24V29H18Z" fill="var(--lamplight)" />
      </svg>
    )
  }
  return (
    <svg role="img" aria-label="To Good Wealth" viewBox="56 128 608 320" className={className}>
      <path d="M501.79 384A88 88 0 1 1 618.21 384Z" fill="var(--lamplight)" />
      <path d={TO_GOOD} fill="currentColor" />
      <path d={WEALTH} fill="currentColor" />
      <path d="M56 300H520V322H248V384H664V400H56Z" fill="currentColor" />
      <path d="M504 322H510V384H504Z" fill="currentColor" />
      <path d="M80 338H120V384H80ZM132 338H172V384H132ZM184 338H224V384H184Z" fill="var(--lamplight)" />
      <path d="M482 416H638V426H482ZM518 438H602V448H518Z" fill="var(--lamplight)" />
    </svg>
  )
}
