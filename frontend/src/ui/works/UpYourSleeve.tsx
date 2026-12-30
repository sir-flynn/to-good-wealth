import type { Player } from '../../net/protocol'
import { Column } from '../common/Column'
import text from '../common/text.module.css'

/** What a player has ready for something that has not happened yet. */
export function UpYourSleeve({ me: { cover, builder } }: { me: Player }) {
  if (!cover && !builder) return null
  return (
    <Column title="Up your sleeve">
      {cover && <p className={text.quiet}>Paid-up cover, from your days in The Grind. It halves the next overrun or court award you pay.</p>}
      {builder && <p className={text.quiet}>Somebody's best builder. The next thing you do up cannot overrun.</p>}
    </Column>
  )
}
