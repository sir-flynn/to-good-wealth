import { flushSync } from 'react-dom'
import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Button } from '../common/Button'
import { useOpenTab } from '../common/Tabs'
import { YOU_OWE } from './Accounts'

/** From where money is borrowed to where it is paid back. */
export function RepayLink({ me }: { me: Player }) {
  const openTab = useOpenTab()
  const owed = me.loans.reduce((sum, { balance }) => sum + balance, 0)
  if (owed === 0) return null
  const go = () => {
    flushSync(() => openTab('Accounts'))
    document.getElementById(YOU_OWE)?.focus()
  }
  return <Button onClick={go}>Repay what you owe, {money(owed)}</Button>
}
