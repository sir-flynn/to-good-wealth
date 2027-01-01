import { LEVELS, stepLevel, type Level } from './levels'

/** With a new number whenever Auto begins to judge by other rules, or what it learnt by the last ones would be held against a level. */
const KEY = 'tgw-pace-2'
/** A new browser, a new driver or one busy evening may have changed everything, so nothing is held against a level for longer. */
const FORGOTTEN_MS = 7 * 24 * 60 * 60 * 1000
/** A window this much smaller than the one that was too much is another matter, and so is one this much larger than the one that was not. */
const ALIKE = 0.75

interface Lesson { pixels: number; at: number; times: number }

/** What Auto found out on this device. `slow` are the levels that were too much for it, and `smooth` the highest that was not. */
export interface Learnt {
  renderer: string
  slow: Partial<Record<Level, Lesson>>
  smooth?: { level: Level; pixels: number; at: number }
}

export const nothingLearnt = (renderer: string): Learnt => ({ renderer, slow: {} })

const isFresh = ({ at }: { at: number }, now: number) => now >= at && now - at < FORGOTTEN_MS

/** How often a level was too much lately, in a window no larger than this one. */
export function timesTooSlow({ slow }: Learnt, level: Level, pixels: number, now: number): number {
  const lesson = slow[level]
  return lesson && isFresh(lesson, now) && pixels >= lesson.pixels * ALIKE ? lesson.times : 0
}

/** Where to begin: where it ended the last time, if that is known, or else at the guess. */
export function startingLevel(guess: Level, highest: Level, learnt: Learnt, pixels: number, now: number): Level {
  const { smooth } = learnt
  const known = smooth && isFresh(smooth, now) && pixels * ALIKE <= smooth.pixels ? LEVELS.indexOf(smooth.level) : 0
  let at = Math.min(LEVELS.indexOf(highest), Math.max(LEVELS.indexOf(guess), known))
  while (at > 0 && timesTooSlow(learnt, LEVELS[at], pixels, now)) at--
  return LEVELS[at]
}

export function learnSlow(learnt: Learnt, level: Level, pixels: number, now: number): Learnt {
  const times = timesTooSlow(learnt, level, pixels, now) + 1
  const { smooth } = learnt
  const still = smooth && LEVELS.indexOf(smooth.level) < LEVELS.indexOf(level) ? smooth : { level: stepLevel(level, -1), pixels, at: now }
  return { ...learnt, slow: { ...learnt.slow, [level]: { pixels, at: now, times } }, smooth: still }
}

/** A level that copes now is forgiven whatever it did before, and so are those below it. */
export function learnSmooth(learnt: Learnt, level: Level, pixels: number, now: number): Learnt {
  const slow = Object.fromEntries(Object.entries(learnt.slow).filter(([each]) => LEVELS.indexOf(each as Level) > LEVELS.indexOf(level)))
  return { ...learnt, slow, smooth: { level, pixels, at: now } }
}

/** Nothing at all, if this is another graphics card, if the browser keeps nothing or if it kept something else. */
export function recall(renderer: string): Learnt {
  try {
    const kept = JSON.parse(localStorage.getItem(KEY) ?? 'null') as Learnt | null
    if (kept?.renderer === renderer && typeof kept.slow === 'object' && kept.slow) return kept
  } catch {
    // as good as nothing
  }
  return nothingLearnt(renderer)
}

export function keep(learnt: Learnt) {
  try {
    localStorage.setItem(KEY, JSON.stringify(learnt))
  } catch {
    // it will be found out again the next time
  }
}
