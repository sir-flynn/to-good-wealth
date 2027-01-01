import type { ReactNode } from 'react'
import type { QuarterId } from '../../net/protocol'

/** A roof for each quarter, in 44 by 44, as they are drawn: a house by the water, a stall, a glasshouse and a clock tower. */
const ROOFS: Record<QuarterId, ReactNode> = {
  1: <><path d="M4 20 22 6l18 14Z" fill="#7a4353" /><path d="M8 20h28v18H8Z" fill="#cdb9d0" /><path d="M0 38h44v5H0Z" fill="#7fa3c9" /><path d="M18 27h8v11h-8Z" fill="#53336d" /></>,
  2: <><path d="M3 8h38v14H3Z" fill="#7a4353" /><path d="M12.500 8H22v14h-9.500ZM31.500 8H41v14h-9.500Z" fill="#cdb9d0" /><path d="M7 22h4v21H7ZM33 22h4v21h-4Z" fill="#66564b" /><path d="M5 30h34v9H5Z" fill="#bc9a66" /></>,
  3: <><path d="M4 22a18 16 0 0 1 36 0Z" fill="#a183a6" /><path d="M4 22h36v18H4Z" fill="#cdb9d0" /><path d="M16 8v32M28 8v32M4 22h36" stroke="#53336d" strokeWidth="2" /><path d="M0 39h44v4H0Z" fill="#5f7f6f" /></>,
  4: <><path d="M12 16 22 1l10 15Z" fill="#53336d" /><path d="M14 16h16v27H14Z" fill="#bc9a66" /><path d="m0 30 9-8 8 8v13H0ZM27 30l9-8 8 8v13H27Z" fill="#7a4353" /><circle cx="22" cy="23" r="4.500" fill="#fbf6ea" /></>,
}

export const QuarterMark = ({ id }: { id: QuarterId }) => <svg viewBox="0 0 44 44" aria-hidden="true">{ROOFS[id]}</svg>
