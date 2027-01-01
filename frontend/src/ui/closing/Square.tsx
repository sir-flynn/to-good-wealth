import type { ReactNode } from 'react'

/** The middle of a flat picture that belongs to no card, as `Emblem` shows the middle of one that does. */
export const Square = ({ children }: { children: ReactNode }) => <svg viewBox="120 0 200 200" aria-hidden="true"><path d="M120 0H320V200H120Z" fill="#53336d" />{children}</svg>
