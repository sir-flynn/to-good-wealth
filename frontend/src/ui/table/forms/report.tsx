import { money } from '../../../net/money'
import { CardStage } from '../../card/CardStage'
import { cardMoves } from '../../logic/cardMoves'
import { hardshipOf } from '../../logic/hardship'
import { Answers } from '../Answers'
import { Emblem } from '../emblems/Emblem'
import { PaperCard } from '../PaperCard'
import { Rows } from '../Rows'
import { usePlaces } from '../usePlaces'
import type { FormProps } from '.'
import styles from './Laid.module.css'

/** A bill that was too much for somebody: what went with it, what stays, and how they begin again. */
export function ReportForm(props: FormProps) {
  const { card, state, me, act, busy } = props
  const { places: { form } } = usePlaces()
  const hardship = hardshipOf(state, me.id)
  if (state.turnId !== me.id || !hardship) return <CardStage {...props} />
  const { finish } = cardMoves(card, state, me)
  return (
    <PaperCard
      form="report" title="A fresh start" emblem={form !== 'side' && <Emblem name="box" square />}
      words={<div className={styles.told}><p>{card.title}. {card.body}</p><p><strong>{hardship.title}</strong></p>{hardship.lines.map((line) => <p key={line}>{line}</p>)}</div>}
      figures={<Rows rows={[{ label: 'Cash to begin again', value: money(me.cash), strong: true }]} />}
      answers={finish && <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />}
    />
  )
}
