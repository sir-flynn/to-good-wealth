import { money } from '../../net/money'
import type { GameState, Player } from '../../net/protocol'
import text from '../common/text.module.css'
import { aboutThem } from '../logic/aboutThem'
import { capital } from '../logic/relying'
import { TOO_LATE, worldClock, worldCost } from '../logic/world'
import { Part } from '../table/Pages'
import { Rows } from '../table/Rows'
import { Newspaper, Rules } from './Newspaper'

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
  const mine = worldCost(world, me.id)
  const costs = world.lines.flatMap(({ playerId, cost, why, ready }) => {
    const name = players.find(({ id }) => id === playerId)?.name
    return name ? [{ label: name, value: money(cost), explain: `${capital(aboutThem(why, name))}.${ready ? ` It was halved, because ${aboutThem(ready, name)}.` : ''}` }] : []
  })
  return (
    <Newspaper title={world.title} clock={worldClock(world, state) ?? (world.phase === 'over' ? 'It is over' : TOO_LATE.slice(0, -1))} story={world.body} onClose={onClose}>
      {mine && <p className={text.note}>{mine}</p>}
      {costs.length > 0 && <Part title="What it has cost"><Rows rows={costs} /></Part>}
      <Part title="What it does"><Rules rules={RULES} /></Part>
    </Newspaper>
  )
}
