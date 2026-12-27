import type { PastCover } from '../../net/protocol'
import text from '../common/text.module.css'
import { coverHindsight } from '../logic/insurance'

/** What earlier choices about cover came to, newest first. */
export const CoverPast = ({ past }: { past: PastCover[] }) =>
  [...past].reverse().map((cover) => <p key={cover.id} className={text.body}>{coverHindsight(cover)}</p>)
