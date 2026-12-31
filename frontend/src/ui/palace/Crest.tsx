/** The crest at the head of a letter from the Palace. It is our own: a sword standing on a cushion, between two sprigs. */
export function Crest({ className }: { className?: string }) {
  const leaf = 'M0 0 C7 -4 8 -13 1 -19 C-6 -13 -6 -5 0 0 Z'
  const sprig = [[27, 82, -58], [18, 66, -36], [15, 48, -14], [19, 31, 10], [29, 17, 34]]
  const leaves = sprig.map(([x, y, turn]) => <path key={y} d={leaf} transform={`translate(${x} ${y}) rotate(${turn})`} />)
  return (
    <svg className={className} viewBox="0 0 120 112" aria-hidden="true">
      <g fill="var(--crest)">
        <g>{leaves}<path d="M42 96 C10 84 8 40 32 14" fill="none" stroke="var(--crest)" strokeWidth={2} /></g>
        <g transform="matrix(-1 0 0 1 120 0)">{leaves}<path d="M42 96 C10 84 8 40 32 14" fill="none" stroke="var(--crest)" strokeWidth={2} /></g>
        <path d="M57 26 L60 74 L63 26 Z" transform="rotate(180 60 48)" />
        <path d="M46 71 H74 V76 H46 Z M57 76 H63 V85 H57 Z" />
      </g>
      <path d="M34 90 C42 84 78 84 86 90 C91 95 91 101 86 105 C78 109 42 109 34 105 C29 101 29 95 34 90 Z" fill="var(--velvet)" />
      <g fill="var(--crest)"><circle cx="33" cy="90" r="3" /><circle cx="87" cy="90" r="3" /><circle cx="33" cy="105" r="3" /><circle cx="87" cy="105" r="3" /></g>
    </svg>
  )
}
