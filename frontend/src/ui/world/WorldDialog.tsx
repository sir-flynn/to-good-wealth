import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import { Dialog } from '../common/Dialog'
import { FactList } from '../common/FactList'
import { Section } from '../common/Section'
import text from '../common/text.module.css'
import { aboutThem } from '../logic/aboutThem'
import { capital } from '../logic/relying'
import { TOO_LATE, worldClock, worldCost } from '../logic/world'

const RULES = [
  'It lasts three rounds, and touches everybody.',
  'In The Grind it is one bill, of 5% of your salary. In The Good Life each payday is 5% smaller for each hotel you own, up to 30%.',
  'It costs half as much for anybody who was ready.',
  'Once it has arrived and somebody has their dream, one that somebody could still buy costs 15% less, until the end of the game. Its points do not change.',
  'If you have your dream and own a hotel, one of your problems may be about it.',
]

/** What is happening to everybody, what it does and what it has cost each of them. */
export function WorldDialog({ state, me, onClose }: { state: GameState; me: Player; onClose: () => void }) {
  const { world, players } = state
  if (!world) return null
  const nameOf = (id: string) => players.find((player) => player.id === id)?.name
  const mine = worldCost(world, me.id)
  const costs = world.lines.flatMap(({ playerId, cost, why, ready }) => {
    const name = nameOf(playerId)
    return name ? [{ label: name, value: money(cost), explain: `${capital(aboutThem(why, name))}.${ready ? ` It was halved, because ${aboutThem(ready, name)}.` : ''}` }] : []
  })
  return (
    <Dialog title={world.title} onClose={onClose}>
      <Section title={worldClock(world, state) ?? (world.phase === 'over' ? 'It is over' : TOO_LATE.slice(0, -1))}>
        <p className={text.body}>{world.body}</p>
        {mine && <p className={text.note}>{mine}</p>}
      </Section>
      <Section title="What it does">{RULES.map((rule) => <p key={rule} className={text.body}>{rule}</p>)}</Section>
      {costs.length > 0 && <Section title="What it has cost"><FactList facts={costs} /></Section>}
    </Dialog>
  )
}
