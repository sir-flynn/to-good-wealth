import type { Character } from '../describe'
import { readPlan, type PlanFile } from './file'
import type { Plan } from './plan'

/** Every plan that has been drawn and looked at, fetched only when a town that stands on it is. */
const FILES = import.meta.glob<PlanFile>('./*-*.json', { import: 'default' })

const known = new Map<string, Promise<Plan>>()

/** The names of the plans there are of a character, in order. */
export const plansOf = (character: Character, names = Object.keys(FILES)) => names.map((path) => path.slice(2, -5)).filter((name) => name.startsWith(`${character}-`)).sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]))

/**
 * How many plans of each kind a new game deals from. A game keeps this number beside its seed for as long as it runs, so that a plan drawn
 * later comes only into games that begin after it, and never moves a town that somebody is living in. Raise it when every kind has the new plan.
 */
export const DEALT = 2
/** A game that kept no number began when there were this many. This never changes. */
const AT_FIRST = 2

/** What a game kept of `DEALT`. One that kept nothing may well say 0, as its server does for any number it was never given. */
export type Kept = number | null | undefined

/**
 * The name of a town's plan, in a game that deals from the first `kept` of its kind. Plans that were added since make no difference. A page
 * older than the game may not have them all, and says so: it would show this town on other ground than everybody else sees.
 */
export function planName({ character, plan }: { character: Character; plan: number }, kept: Kept, names = plansOf(character)): string {
  const dealt = Number.isInteger(kept) && kept! >= 1 ? kept! : AT_FIRST
  if (dealt > names.length) throw new Error(`This game deals from ${dealt} plans of a ${character} town, and this page has ${names.length}`)
  return names[plan % dealt]
}
/** The ground plan for a town. Whoever asks must say what the game kept, even if that is nothing. */
export const planFor = async (town: { character: Character; plan: number }, kept: Kept): Promise<Plan> => planNamed(planName(town, kept))
export function planNamed(name: string): Promise<Plan> {
  let plan = known.get(name)
  if (!plan) {
    known.set(name, (plan = FILES[`./${name}.json`]().then(readPlan)))
    plan.catch(() => known.delete(name))
  }
  return plan
}
