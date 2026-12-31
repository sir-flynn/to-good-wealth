// What the stage does with its times, and how it clears itself for the next towns. Neither needs a browser.

/** The quickest quarter of some times and their middle, in thousandths of a second. */
export function summary(times: readonly number[]) {
  const all = [...times].sort((a, b) => a - b)
  return { quick: all[all.length >> 2], middle: all[all.length >> 1] }
}
const round = (ms: number) => +ms.toFixed(2)
/**
 * How long a picture takes without the towns, and what they add. Whatever else a busy computer does only ever adds to a time, so the quickest
 * quarter says what the drawing itself costs, and the middle what this computer took while it was measured. Neither is to be given alone.
 */
export function compared(shown: readonly number[], hidden: readonly number[]) {
  if (!shown.length || !hidden.length) return 'no time could be taken'
  const [all, rest] = [summary(shown), summary(hidden)]
  return { without: { quick: round(rest.quick), middle: round(rest.middle) }, towns: { quick: round(all.quick - rest.quick), middle: round(all.middle - rest.middle) } }
}

/** What has to be let go of on the graphics card before something else stands there. */
export function keeper() {
  let held: (() => void)[] = []
  return {
    hold: (dispose: () => void) => { held.push(dispose) },
    letGo() {
      held.forEach((dispose) => dispose())
      held = []
    },
  }
}
