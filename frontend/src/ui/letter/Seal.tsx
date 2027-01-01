import { useId } from 'react'
import { Envelope, RED } from './envelope'

/** The seal of the invented Ministry of Brown Envelopes as it is printed: a flat envelope in a ring, with its name beside it. */
export const Ring = ({ className }: { className?: string }) => (
  <svg className={className} viewBox="0 0 48 48" fill="none" stroke="var(--dusk)" strokeWidth={2.5} aria-hidden="true">
    <circle cx="24" cy="24" r="22" />
    <path d="M12 16h24v17H12zM12 17l12 9 12-9" />
  </svg>
)

/** The same in red from a rubber stamp, with its words round it. */
export function Stamp({ label, className }: { /** What it says to somebody who cannot see it. */ label: string; className?: string }) {
  const id = useId()
  return (
    <svg className={className} viewBox="0 0 240 240" role="img" aria-label={label}>
      <defs>
        <path id={`${id}top`} d="M29 120a91 91 0 0 1 182 0" />
        <path id={`${id}foot`} d="M16.5 120a103.5 103.5 0 0 0 207 0" />
      </defs>
      <circle cx="120" cy="120" r="115" fill="none" stroke={RED.ink} strokeWidth={5} />
      <circle cx="120" cy="120" r="80" fill="none" stroke={RED.ink} strokeWidth={2.5} />
      <g fill={RED.ink} fontSize={12.5} textAnchor="middle" style={{ fontFamily: 'var(--krona)' }}>
        <text wordSpacing={4} textLength={270} lengthAdjust="spacing"><textPath href={`#${id}top`} startOffset="50%">MINISTRY OF BROWN ENVELOPES</textPath></text>
        <text><textPath href={`#${id}foot`} startOffset="50%">WE DID MENTION IT</textPath></text>
      </g>
      <path d="M22 143l6-5 6 5-6 5ZM206 143l6-5 6 5-6 5Z" fill={RED.ink} />
      <Envelope inks={RED} />
    </svg>
  )
}
