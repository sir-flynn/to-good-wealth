import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { YOU_OWE } from './Accounts'
import { useGoToPage } from './pages'

/** From where money is borrowed to where it is paid back. */
export function RepayLink({ me }: { me: Player }) {
  const go = useGoToPage()
  const owed = me.loans.reduce((sum, { balance }) => sum + balance, 0)
  if (owed === 0) return null
  return <Button onClick={() => go('What you own', YOU_OWE)}>Repay what you owe, {money(owed)}</Button>
}
