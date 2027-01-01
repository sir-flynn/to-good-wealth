import type { Card, HomeQuestion } from '../../net/protocol'
import { AnswerButton } from '../common/AnswerButton'
import { ButtonRow } from '../common/ButtonRow'
import text from '../common/text.module.css'
import { choseWords } from '../logic/mending'
import { Answers } from '../table/Answers'
import { Emblem } from '../table/emblems/Emblem'
import { emblemOf } from '../table/emblems/names'
import told from '../table/forms/Laid.module.css'
import { PaperCard } from '../table/PaperCard'
import type { ActionSender } from '../turn/useAction'
import { HelpLink } from './HelpLink'
import styles from './SleepingStage.module.css'

/** In place of the card that the table sees. Nobody else is told what it asks, or what was answered. The real help always comes before the answers. */
export function SleepingStage({ question, card, waiting, act, busy }: ActionSender & { question: HomeQuestion; card: Card; waiting: boolean }) {
  const { title, body, answers, notes = [], outcome } = question
  return (
    <PaperCard
      form="story" title={title} emblem={<Emblem name={emblemOf(card)} square />}
      words={<div className={told.told}>{outcome ? <><p className={text.quiet}>{choseWords(question)}</p><p>{outcome.text}</p></> : <p>{body}</p>}<p className={text.quiet}>Only you can see this.</p></div>}
      answers={waiting && (
        <>
          <HelpLink />
          {outcome
            ? <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />
            : <div className={styles.answers}><ButtonRow>{answers.map((label, option) => <AnswerButton key={label} label={label} detail={notes[option] ?? ''} short={0} busy={busy} onClick={() => act({ type: 'answer', option })} />)}</ButtonRow></div>}
        </>
      )}
    />
  )
}
