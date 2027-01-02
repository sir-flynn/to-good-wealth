export interface Inks { ink: string; paper: string; pane: string; white: string }

export const BROWN: Inks = { ink: 'var(--seal)', paper: 'var(--envelope)', pane: 'var(--seal-pane)', white: '#fff' }
export const RED: Inks = { ink: 'var(--stamp)', paper: 'none', pane: 'none', white: 'none' }

/** The envelope of the Ministry: its flap, its little window, and somebody looking out of it. */
export const Envelope = ({ inks: { ink, paper, pane, white } }: { inks: Inks }) => (
  <g stroke={ink} strokeWidth={5} strokeLinejoin="round" strokeLinecap="round">
    <rect x="58" y="82" width="124" height="82" rx="3" fill={paper} />
    <path d="M58 85 120 121 182 85" fill="none" />
    <rect x="78" y="124" width="84" height="28" rx="6" fill={pane} />
    <path d="M92 138a11 11 0 0 1 22 0ZM126 138a11 11 0 0 1 22 0Z" fill={white} strokeWidth={3} transform="translate(0 4)" />
    <circle cx="107" cy="138" r="4" fill={ink} stroke="none" />
    <circle cx="141" cy="138" r="4" fill={ink} stroke="none" />
  </g>
)
