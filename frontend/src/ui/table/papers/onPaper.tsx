import { CardStage } from '../../card/CardStage'
import type { FormProps } from '../forms'
import { usePapers } from './usePapers'

/** A form that is one of the papers for whoever's card it is. Whoever looks on gets the card, and so does everybody until the papers are here. */
export const onPaper = (name: 'Bill' | 'Payday' | 'Report') => function Form(props: FormProps) {
  const Paper = usePapers()?.[name]
  return Paper && props.state.turnId === props.me.id ? <Paper {...props} /> : <CardStage {...props} />
}
