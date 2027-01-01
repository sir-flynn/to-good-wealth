import type { Legacy, Player } from '../../net/protocol'
import { TableNews } from '../closing/TableNews'
import { legacyFacts, legacyStory } from '../logic/legacy'
import { Emblem } from '../table/emblems/Emblem'

interface Props { legacy: Legacy; me: Player; onCarryOn: () => void }

/** Somebody has given it to everybody, and a rule changes for the whole table. */
export function LegacyNews({ legacy, me, onCarryOn }: Props) {
  const giver = legacy.byId === me.id ? 'You have' : `${legacy.by} has`
  return (
    <TableNews
      emblem={<Emblem name="bill" square />}
      title={`${giver} changed the rules`} subtitle={`${legacy.name} belongs to everybody now.`}
      about={legacyStory(legacy, me)} facts={legacyFacts(legacy, me)} onCarryOn={onCarryOn}
    />
  )
}
