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

/** The name of a town's plan, in a game that deals from the first `dealt` of its kind. Plans that were added since make no difference. */
export function planName({ character, plan }: { character: Character; plan: number }, dealt = AT_FIRST, names = plansOf(character)): string {
  const among = names.slice(0, dealt)
  return among[plan % among.length]
}
/** The ground plan for a town. */
export const planFor = (town: { character: Character; plan: number }, dealt?: number): Promise<Plan> => planNamed(planName(town, dealt))
export function planNamed(name: string): Promise<Plan> {
  let plan = known.get(name)
  if (!plan) {
    known.set(name, (plan = FILES[`./${name}.json`]().then(readPlan)))
    plan.catch(() => known.delete(name))
  }
  return plan
}
