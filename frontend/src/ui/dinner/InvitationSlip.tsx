import type { DinnerInvitation } from '../../net/protocol'
import { Icon } from '../common/Icon'
import { Answers } from '../table/Answers'
import { Decision } from '../turn/Decision'
import type { ActionSender } from '../turn/useAction'
import { InvitationCard } from './InvitationCard'
import styles from './Slip.module.css'

/** An invitation to a table in the sky, as a turn begins. Nobody else is told that it came. */
export function InvitationSlip({ invitation, act, busy }: ActionSender & { invitation: DinnerInvitation }) {
  const { title, answers } = invitation
  return (
    <Decision
      name="invitation" title={title} detail="Only you can see this. It waits until you roll on your next turn." sheet="An invitation"
      mark={<span className={styles.mark}><Icon name="kind:letter" size={20} /></span>}
      answers={<Answers busy={busy} answers={answers.map((label, option) => ({ label, cue: 'ui-confirm', onPress: () => act({ type: 'answerInvitation', option }) }))} />}
    >
      <InvitationCard invitation={invitation} />
    </Decision>
  )
}
