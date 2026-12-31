import type { Character } from '../describe'
import { readPlan, type PlanFile } from './file'
import type { Plan } from './plan'

/** Every plan that has been drawn and looked at, fetched only when a town that stands on it is. */
const FILES = import.meta.glob<PlanFile>('./*-*.json', { import: 'default' })

const known = new Map<string, Promise<Plan>>()

/** The names of the plans there are of a character, in order. */
export const plansOf = (character: Character, names = Object.keys(FILES)) => names.map((path) => path.slice(2, -5)).filter((name) => name.startsWith(`${character}-`)).sort((a, b) => Number(a.split('-')[1]) - Number(b.split('-')[1]))

/** The ground plan for a town. One that is not drawn yet falls back to one that is. */
export function planFor({ character, plan }: { character: Character; plan: number }): Promise<Plan> {
  const drawn = plansOf(character)
  return planNamed(drawn[plan % drawn.length])
}
export function planNamed(name: string): Promise<Plan> {
  let plan = known.get(name)
  if (!plan) {
    known.set(name, (plan = FILES[`./${name}.json`]().then(readPlan)))
    plan.catch(() => known.delete(name))
  }
  return plan
}
