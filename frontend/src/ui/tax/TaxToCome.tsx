import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Switch } from '../../settings/Switch'
import { Explain } from '../common/Explain'
import { capital } from '../logic/balanceSheet'
import { bankShut } from '../logic/loans'
import { TAX_EXPLAINED, whenDue } from '../logic/tax'
import { useAction } from '../turn/useAction'
import styles from './TaxToCome.module.css'

/** Beside a player's money: what they will owe the Ministry, and the switch that puts it aside as they go. */
export function TaxToCome({ state, me }: { state: GameState; me: Player }) {
  const { act, busy } = useAction()
  const { ministry } = me
  if (!ministry) return null
  const { toCome, pot, saving } = ministry
  const now = `${pot > 0 ? `${money(pot)} so far, ` : ''}${whenDue(ministry)}`
  const shut = bankShut(state, me, 'change this')
  return (
    <div className={styles.tax}>
      <p className={styles.line}><span>Tax to come<Explain about="tax to come">{TAX_EXPLAINED}</Explain></span><span>{money(toCome)}</span></p>
      <Switch label="Set it aside each payday" note={shut ? `${capital(now)}. ${shut}` : capital(now)} checked={saving} disabled={shut !== null} onChange={(on) => { if (!busy) act({ type: 'setAside', option: on ? 1 : 0 }) }} />
    </div>
  )
}
