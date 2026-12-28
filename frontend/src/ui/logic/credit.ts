import type { Credit, GameState, Player } from '../../net/protocol'
import { money } from '../../net/money'
import { LOAN_STEP, monthlyPayment } from './loans'

export const TOP_SCORE = 999
const START_SCORE = 500
const THIN_SCORE = 599
const FAIR_FROM = 420
const RECOVERY = 25 // the least a payday met adds while the score is below Fair

interface Band { name: string; from: number; margin: number }

/** Lowest first. Margin is added to the bank's own. Mirrors creditBands in backend/internal/game/credit.go. */
const BANDS: Band[] = [
  { name: 'Poor', from: 0, margin: 40 },
  { name: 'Shaky', from: 300, margin: 20 },
  { name: 'Fair', from: FAIR_FROM, margin: 0 },
  { name: 'Good', from: 600, margin: -20 },
  { name: 'Excellent', from: 760, margin: -40 },
]

export const bandOf = (score: number): Band => BANDS.reduce((found, band) => (score >= band.from ? band : found))

type Scored = Pick<Player, 'credit'> | undefined

const scoreOf = (player: Scored) => player?.credit?.score ?? START_SCORE

/** The one value the price of a player's bank loan takes from their score. */
export const creditMargin = (player: Scored) => bandOf(scoreOf(player)).margin

/** The same player with a score one band lower, which is how the bank prices a loan before agreeing to it. */
export function markedDown(player: Player): Player {
  if (!player.credit) return player // an older server does not look ahead
  const below = BANDS[Math.max(0, BANDS.indexOf(bandOf(player.credit.score)) - 1)]
  return { ...player, credit: { ...player.credit, score: below.from } }
}

/** What the next band up would take, and what it would be worth. */
export function nextBand(player: Player): string {
  const score = scoreOf(player)
  const band = bandOf(score)
  const next = BANDS[BANDS.indexOf(band) + 1]
  if (!next) return 'The bank has no better price than this.'
  const points = next.from - score
  const gain = `${points} more ${points === 1 ? 'point' : 'points'} would make it ${next.name}, and save ${money(band.margin - next.margin)} a month on each ${money(LOAN_STEP)}.`
  if (score >= FAIR_FROM) return gain
  const paydays = Math.ceil(points / RECOVERY)
  return `${gain} ${paydays === 1 ? 'One payday' : `${paydays} paydays`} without being forced to borrow will do it.`
}

const FRESH_START = 150 // points, for losing everything
const LOWEST_SCORE = 240

/** What a fresh start takes off somebody's score, and whether the bank then charges them more. */
export function freshStartMark(player: Player): string {
  if (!player.credit) return ''
  const { score } = player.credit
  const after = Math.max(LOWEST_SCORE, score - FRESH_START)
  if (after === score) return ''
  return `Your credit score drops by ${score - after}${bandOf(after) === bandOf(score) ? '' : ', so the bank charges you more'}.`
}

export interface Mark { key: string; why: string; /** The bank's thoughts on it. */ more: string; change: number }

/** What moved the score, newest first. The same habit several times running is said once, with what it came to. */
export function recentMarks({ marks }: Credit): Mark[] {
  const runs: { key: string; why: string; change: number; times: number }[] = []
  for (const { turn, change, why } of [...marks].reverse()) {
    const last = runs.at(-1)
    if (last?.why === why) {
      last.change += change
      last.times++
    } else runs.push({ key: `${turn} ${why}`, why, change, times: 1 })
  }
  return runs.map(({ key, why, change, times }) => {
    const [first, ...rest] = why.split(/(?<=\.) /)
    return { key, change, why: `${first.replace(/\.$/, '')}${times > 1 ? `, ${times} times running` : ''}`, more: rest.join(' ') }
  })
}

/** What the score has been worth so far, in pounds. Null until it has made a difference. */
export function creditWorth(player: Player): string | null {
  const saved = player.credit?.saved ?? 0
  if (saved === 0) return null
  return `Your credit score has ${saved > 0 ? 'saved' : 'cost'} you ${money(Math.abs(saved))} in payments, compared with a Fair one.`
}

/** For someone the bank does not know yet: why their score is stuck, and what would change that. */
export function bankAdvice(player: Player): string | null {
  if (!player.credit || player.credit.proven) return null
  if (player.loans.some(({ id }) => id === 'bank')) {
    return 'This is your first loan here. Meet a payday while you still owe it, and the bank has something to judge you by.'
  }
  return `The bank has never lent to you and been paid back, so it has little to go on. Your score stops at ${THIN_SCORE} until it has.`
}

/** Whether the player asked for a loan so recently that another would count against them more. */
export const isCooling = (player: Player) => (player.credit?.cooling ?? 0) > 0

/** A word of warning before asking for a loan. */
export function askingCost(player: Player): string {
  const cooling = player.credit?.cooling ?? 0
  if (cooling === 0) return 'Asking marks your credit score down a little.'
  return `You asked for a loan not long ago. Asking again ${cooling === 1 ? 'this turn' : `in the next ${cooling} turns`} looks worrying, and marks your credit score down more.`
}

/** News for the start of a turn: only when the score fell sharply, or the bank's price changed. */
export function creditNews(player: Player, state: GameState): string | null {
  const marks = (player.credit?.marks ?? []).filter(({ turn }) => turn === state.turnNo)
  const change = marks.reduce((sum, mark) => sum + mark.change, 0)
  const score = scoreOf(player)
  const was = bandOf(score - change)
  const now = bandOf(score)
  if (marks.length === 0 || (change > -20 && was === now)) return null
  // The reason given has to be one that pushed the way the score went.
  const main = marks.reduce((a, b) => (b.change * change > a.change * change ? b : a))
  const moved = `Your credit score is ${change < 0 ? 'down' : 'up'} ${Math.abs(change)} to ${score}. ${main.why}`
  if (was === now) return moved
  const price = `That makes it ${now.name}: the bank now charges you ${money(monthlyPayment(player, LOAN_STEP))} a month for each ${money(LOAN_STEP)}`
  const owed = player.loans.find(({ id }) => id === 'bank')?.balance ?? 0
  const difference = (owed / LOAN_STEP) * (now.margin - was.margin)
  if (difference === 0) return `${moved} ${price}.`
  return `${moved} ${price}, so your loan costs ${money(Math.abs(difference))} a month ${difference > 0 ? 'more' : 'less'}.`
}
