import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { FirstSteps } from '../guide/FirstSteps'
import { noteTold } from '../guide/tips'
import { useTip } from '../guide/useTip'
import { dreamOf } from '../logic/progress'
import { aJob, listOf } from '../logic/words'
import { Answers } from '../table/Answers'
import { Emblem } from '../table/emblems/Emblem'
import { PaperCard } from '../table/PaperCard'
import '../table/papers/room.css'
import { useFetchPapers } from '../table/papers/usePapers'
import { Rows } from '../table/Rows'
import { usePlaces } from '../table/usePlaces'

interface Props { state: GameState; me: Player; onCarryOn: () => void }

/** Who a player is, what they are after and who begins, before their first turn. */
export function OpeningStage({ state, me, onCarryOn }: Props) {
  const { places: { form } } = usePlaces()
  useFetchPapers()
  const [first] = state.players
  const dream = dreamOf(state, me)
  const guiding = useTip('steps', true, state, 'game')
  const carryOn = () => {
    if (guiding) noteTold('steps', true)
    onCarryOn()
  }
  return (
    <PaperCard
      form="report" title={`You are ${aJob(me.profession)}`} emblem={form !== 'side' && <Emblem name="coins" square />}
      words={
        <>
          {state.race && <p>It is a race to {state.race.flag} points. {me.holdings.length > 0 && `You begin with ${listOf(me.holdings.map(({ name }) => name))}${me.holdings.some(({ tied }) => tied) ? ', which you cannot sell in the first five rounds' : ''}. `}Your first 10 are for leaving The Grind.</p>}
          {guiding && <div data-on="dusk"><FirstSteps /></div>}
        </>
      }
      figures={
        <Rows rows={[
          { label: 'Your pay', value: `${money(me.salary)} a month` },
          { label: 'Left after bills', value: `${money(me.finances.cashflow)} a month` },
          ...(dream ? [{ label: 'Your dream', value: dream.name }] : []),
          { label: 'Goes first', value: `${first.id === me.id ? 'You' : first.name}, drawn at random` },
        ]} />
      }
      answers={<Answers only busy={false} answers={[{ label: 'Carry on', cue: 'ui-confirm', onPress: carryOn }]} />}
    />
  )
}
