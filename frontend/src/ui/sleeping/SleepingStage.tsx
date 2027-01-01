import type { HomeQuestion } from '../../net/protocol'
import { Choices } from '../affairs/Choices'
import { AnswerButton } from '../common/AnswerButton'
import text from '../common/text.module.css'
import { choseWords } from '../logic/mending'
import { Answers } from '../table/Answers'
import { Emblem } from '../table/emblems/Emblem'
import { PaperCard } from '../table/PaperCard'
import type { ActionSender } from '../turn/useAction'
import { HelpLink } from './HelpLink'
import told from '../affairs/Told.module.css'
import styles from './SleepingStage.module.css'

/** In place of the card that the table sees. Nobody else is told what it asks, or what was answered. The real help always comes before the answers. */
export function SleepingStage({ question, waiting, act, busy }: ActionSender & { question: HomeQuestion; waiting: boolean }) {
  const { title, body, answers, notes = [], outcome } = question
  return (
    <PaperCard
      form="story" title={title} emblem={<Emblem name="bill" square />}
      words={<div className={told.told} data-told="story">{outcome ? <><p className={text.quiet}>{choseWords(question)}</p><p>{outcome.text}</p></> : <p className={told.tale}>{body}</p>}<p className={text.quiet}>Only you can see this.</p></div>}
      answers={waiting && (
        <>
          <HelpLink />
          {outcome
            ? <Answers only busy={busy} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: () => act({ type: 'done' }) }]} />
            : <div className={styles.answers}><Choices>{answers.map((label, option) => <AnswerButton key={label} label={label} detail={notes[option] ?? ''} busy={busy} onClick={() => act({ type: 'answer', option })} />)}</Choices></div>}
        </>
      )}
    />
  )
}
