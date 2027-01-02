import type { CSSProperties, ReactNode } from 'react'
import { money } from '../../net/money'
import type { Player } from '../../net/protocol'
import { Explain } from '../common/Explain'
import { incomeLines, type SheetLine, spendingLines } from '../logic/balanceSheet'
import { signedMoney } from '../logic/signedMoney'
import { Fit } from './Fit'
import styles from './Month.module.css'

const COMING_IN = 'Your salary stops the day you leave The Grind. Passive income is what your assets pay you, whether or not you go to work. When it is more than your expenses, you are free.'
const GOING_OUT = 'The tax on your wages never changes, and is taken before you see them. Living costs are rent, food, heating and the rest. Clearing a loan brings expenses down, which gets you out of The Grind sooner. A pension is not an expense, because the money is still yours.'
const LEFT = 'Income minus expenses, and minus anything that goes into your pension. You get it each time you land on or pass a payday.'

const IN = ['#a183a6', '#bc9a66', '#7a4353', '#6e4c8a', '#c2aac4', '#66564b', '#53336d', '#8a6a9c']
const OUT = ['#53336d', '#6e4c8a', '#8a6a9c', '#a183a6', '#c2aac4', '#7a4353', '#bc9a66', '#66564b', '#b98a94', '#8f7a5c']
const KEPT = '#ffb469'

/** Shorter than in a list, as the heading says the rest. */
const SHORT: Record<string, string> = { tax: 'Tax', costs: 'Living costs' }

const sum = (lines: { value: number }[]) => lines.reduce((all, { value }) => all + Math.max(0, value), 0)

interface Part extends SheetLine { colour: string }
const coloured = (lines: SheetLine[], colours: string[]): Part[] => lines.map((line, i) => ({ ...line, colour: colours[i % colours.length] }))

/** One bar in parts, from the top, as high as its sum is beside the larger one. The figures beside it are read, and the bar is only to be seen. */
function Stack({ parts, most }: { parts: Part[]; most: number }) {
  return (
    <span className={styles.stack} aria-hidden="true">
      {parts.filter(({ value }) => value > 0).map(({ id, value, colour }) => <i key={id} style={{ flexGrow: value / Math.max(1, most), background: colour }} />)}
      <i className={styles.rest} style={{ flexGrow: Math.max(0, 1 - sum(parts) / Math.max(1, most)) }} />
    </span>
  )
}

/** What each part of a bar is. Those that take from a payday may carry a minus. */
const Legend = ({ parts, minus }: { parts: Part[]; minus?: boolean }) => (
  <ul className={styles.legend}>
    {parts.map(({ id, label, detail, value, colour }) => (
      <li key={id} style={{ '--part': colour } as CSSProperties}>
        <span>{label}</span> <span className={styles.amount}>{money(minus ? -value : value)}</span>
        {detail && <small>{detail}</small>}
      </li>
    ))}
  </ul>
)

const Total = ({ label, value, explain }: { label: string; value: number; explain: string }) => (
  <div>
    <p className={styles.label}>{label}<Explain about={label}>{explain}</Explain></p>
    <Fit most={20} className={styles.figure}>{money(value)}</Fit>
  </div>
)

/** A month in The Grind: what comes in beside what goes out, on one scale, with what is left in lamplight. */
export function Month({ me }: { me: Player }) {
  const { income, expenses, cashflow, pension = 0 } = me.finances
  const comes = coloured(incomeLines(me), IN)
  const goes = coloured([...spendingLines(me).map((line) => ({ ...line, label: SHORT[line.id] ?? line.label })), ...(pension > 0 ? [{ id: 'pension', label: 'Into your pension', value: pension }] : [])], OUT)
  const kept = { id: 'left', label: '', value: Math.max(0, cashflow), colour: KEPT }
  const most = Math.max(sum(comes), sum(goes) + kept.value)
  return (
    <div className={styles.month}>
      <section className={styles.comes} aria-label="Comes in">
        <Total label="Comes in" value={income} explain={COMING_IN} />
        <div className={styles.beside}>
          <Stack parts={comes} most={most} />
          <ul className={styles.sources}>{comes.map(({ id, label, detail, value }) => <li key={id}>{label} <span className={styles.amount}>{money(value)}</span>{detail && <small>{detail}</small>}</li>)}</ul>
        </div>
      </section>
      <section className={styles.goes} aria-label="Goes out">
        <Total label="Goes out" value={expenses} explain={GOING_OUT} />
        <div className={styles.beside}>
          <Stack parts={[...goes, kept]} most={most} />
          <div className={styles.told}>
            <Legend parts={goes} />
            <div className={styles.left}>
              <p className={styles.keeps}>Left each payday<Explain about="Left each payday">{LEFT}</Explain></p>
              <Fit most={26} className={styles.figure}>{cashflow > 0 ? signedMoney(cashflow) : money(cashflow)}</Fit>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}

interface PaydayProps { brings: SheetLine[]; takes: SheetLine[]; income: number; children?: ReactNode }

/** A payday in The Good Life, after tax: what each kind of thing brings, and what it all costs to live like that. */
export function Payday({ brings, takes, income, children }: PaydayProps) {
  const parts = coloured(brings, IN)
  return (
    <div className={`${styles.beside} ${styles.payday}`}>
      <Stack parts={parts} most={sum(parts)} />
      <div className={styles.told}>
        <Legend parts={parts} />
        <p className={styles.income}><span>Income</span> <span className={styles.amount}>{money(income)}</span></p>
        {takes.length > 0 && <Legend parts={takes.map((line) => ({ ...line, colour: 'transparent' }))} minus />}
        {children}
      </div>
    </div>
  )
}
