import type { DinnerReply } from '../../net/protocol'
import text from '../common/text.module.css'
import { sumsOf } from './words'

/** What came of an evening. */
export function CameOf({ reply }: { reply: DinnerReply }) {
  const sums = sumsOf(reply)
  return (
    <div role="status">
      {sums && <p className={text.note}>{sums}</p>}
      <p>{reply.text}</p>
    </div>
  )
}
