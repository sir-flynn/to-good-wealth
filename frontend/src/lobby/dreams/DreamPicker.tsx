import { audio } from '../../audio'
import type { Dream, DreamId, Player } from '../../net/protocol'
import { useDraft } from '../useDraft'
import { rememberDream } from '../usualChoices'
import { ChosenDream } from './ChosenDream'
import { DreamGrid } from './DreamGrid'
import styles from './DreamPicker.module.css'
import { surprise } from './groups'
import { useDreamOnTerrace } from './useDreamOnTerrace'

interface Props { dreams: Dream[]; chosen: DreamId; others: Player[]; onChoose: (dreamId: DreamId) => void }

export function DreamPicker({ dreams, chosen, others, onChoose }: Props) {
  const { shown, choose } = useDraft(chosen, onChoose)
  const dream = dreams.find(({ id }) => id === shown)
  useDreamOnTerrace(shown, shown === chosen)

  function pick(dreamId: DreamId, cue = 'ui-click') {
    audio.play(cue)
    rememberDream(dreamId)
    choose(dreamId)
  }

  return (
    <div className={styles.picker}>
      {dream && (
        <ChosenDream
          dream={dream}
          others={others}
          onSurprise={() => pick(surprise(dreams, shown, others.map((player) => player.dreamId)), 'ui-confirm')}
        />
      )}
      <DreamGrid dreams={dreams} chosen={shown} others={others} onPick={pick} />
    </div>
  )
}
