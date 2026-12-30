import type { Card, HomeQuestion } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { Button } from '../common/Button'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { choseWords } from '../logic/mending'
import { Stage } from '../turn/Stage'
import type { ActionSender } from '../turn/useAction'
import { HelpLink } from './HelpLink'

/** In place of the card that the table sees. Nobody else is told what it asks, or what was answered. */
export function SleepingStage({ question, card, waiting, act, busy }: ActionSender & { question: HomeQuestion; card: Card; waiting: boolean }) {
  const { title, body, answers, notes = [], outcome } = question
  return (
    <Stage
      title={title}
      icon={`kind:${card.kind}`}
      actions={waiting && (
        <ButtonRow>
          <HelpLink />
          {outcome
            ? <Button primary cue="ui-confirm" disabled={busy} onClick={() => act({ type: 'done' })}>Continue</Button>
            : answers.map((label, option) => <AnswerButton key={label} label={label} detail={notes[option] ?? ''} short={0} busy={busy} onClick={() => act({ type: 'answer', option })} />)}
        </ButtonRow>
      )}
    >
      {outcome ? <><p className={text.quiet}>{choseWords(question)}</p><p className={text.body}>{outcome.text}</p></> : <p className={text.body}>{body}</p>}
      <p className={text.quiet}>Only you can see this.</p>
    </Stage>
  )
}
