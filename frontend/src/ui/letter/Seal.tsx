import { useId } from 'react'
import { BROWN, Envelope, RED } from './envelope'

interface Props { /** The seal in print, or in red from a rubber stamp. */ variant?: 'full' | 'stamp'; /** What it says to somebody who cannot see it. Without one it is left out for them. */ label?: string; className?: string }

/** The seal of the invented Ministry of Brown Envelopes. */
export function Seal({ variant = 'full', label, className }: Props) {
  const id = useId()
  const inks = variant === 'full' ? BROWN : RED
  return (
    <svg className={className} viewBox="0 0 240 240" {...(label ? { role: 'img', 'aria-label': label } : { 'aria-hidden': true })}>
      <defs>
        <path id={`${id}top`} d="M29 120a91 91 0 0 1 182 0" />
        <path id={`${id}foot`} d="M16.5 120a103.5 103.5 0 0 0 207 0" />
      </defs>
      <circle cx="120" cy="120" r="115" fill={variant === 'full' ? 'var(--paper)' : 'none'} stroke={inks.ink} strokeWidth={5} />
      <circle cx="120" cy="120" r="80" fill="none" stroke={inks.ink} strokeWidth={2.5} />
      <g fill={inks.ink} fontSize={12.5} textAnchor="middle" style={{ fontFamily: 'var(--krona)' }}>
        <text wordSpacing={4} textLength={270} lengthAdjust="spacing"><textPath href={`#${id}top`} startOffset="50%">MINISTRY OF BROWN ENVELOPES</textPath></text>
        <text><textPath href={`#${id}foot`} startOffset="50%">WE DID MENTION IT</textPath></text>
      </g>
      <path d="M22 143l6-5 6 5-6 5ZM206 143l6-5 6 5-6 5Z" fill={inks.ink} />
      <Envelope inks={inks} />
    </svg>
  )
}
