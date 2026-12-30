import { money } from '../../net/money'
import type { Hidden } from '../../net/protocol'
import { useGame } from '../../net/store'
import text from '../common/text.module.css'

/** Beside a player's money, so that nobody forgets that they can still own up. */
export function HiddenLine() {
  const hidden = useGame((game) => game.mine?.hidden)
  return hidden ? <HiddenReminder hidden={hidden} /> : null
}

export const HiddenReminder = ({ hidden }: { hidden: Hidden }) => <p className={text.quiet}>The Ministry does not know about {money(hidden.tax)} of tax. You can tell it, under Money.</p>
