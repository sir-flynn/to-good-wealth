import { Ministry } from '../papers/Ministry'
import { People } from '../papers/People'
import type { FormProps } from '.'

/** A letter: from the Ministry, or so it says, or from people who count on somebody. */
export const LetterForm = (props: FormProps) => (props.card.publicity && !props.card.from ? <People {...props} publicity={props.card.publicity} /> : <Ministry {...props} />)
