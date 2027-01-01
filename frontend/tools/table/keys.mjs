// Goes through a moment with the keyboard alone, since most who build it are not people at one.
const MOST = 80

/** Where the focus is: what it is on, and whether that can be seen. */
function here() {
  const on = document.activeElement
  if (!on || on === document.body) return null
  const { left, top, right, bottom } = on.getBoundingClientRect()
  const style = getComputedStyle(on)
  const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
  return {
    name: (on.getAttribute('aria-label') ?? on.innerText ?? on.tagName).trim().replace(/\s+/g, ' ').slice(0, 70),
    ringed: style.outlineStyle !== 'none' && parseFloat(style.outlineWidth) >= 2,
    seen: left < innerWidth && top < innerHeight && right > 0 && bottom > 0 && Boolean(hit && (on.contains(hit) || hit.contains(on) || hit.closest('label')?.contains(on))),
  }
}

/** Runs in the page: what is wrong with where the focus begins in a sheet that has just come, if anything. Its title is the place, so that it is read out first and nothing in it is pressed by accident. Something opened from within it may have taken the focus along. */
function begins(pressed) {
  const sheet = [...document.querySelectorAll('dialog[open]')].at(-1)
  if (!sheet || sheet.getAttribute('role') === 'group') return null // one that came by itself takes the keyboard from nobody
  const on = document.activeElement
  const title = document.getElementById(sheet.getAttribute('aria-labelledby'))
  if (title && (on === title || (pressed && sheet.contains(on)))) return null
  return `the sheet “${title?.innerText ?? 'without a title'}” begins at “${(on.ariaLabel ?? on.innerText ?? on.tagName).trim().slice(0, 40)}” and not at its title`
}

/** What Tab stops at, in order, and what is wrong with it. Where the focus begins is looked at first, as this moves it. */
export async function goThrough(page, pressed = false) {
  const first = await page.evaluate(begins, pressed)
  await page.evaluate(() => { document.activeElement?.blur(); getSelection()?.removeAllRanges() })
  const wanted = await page.evaluate(() => {
    const root = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document
    return [...root.querySelectorAll('button:not(:disabled), a[href], input:not(:disabled), summary')].filter((one) => one.tabIndex >= 0 && one.checkVisibility()).length
  })
  const order = []
  const faults = first ? [first] : []
  for (let i = 0; i < MOST; i++) {
    await page.keyboard.press('Tab')
    const at = await page.evaluate(here)
    if (!at) { if (order.length >= wanted) break; continue } // out of the page and round again
    if (order.length && at.name === order[0].name && order.length >= wanted) break
    order.push(at)
    if (!at.ringed) faults.push(`“${at.name}” has the focus and does not show it`)
    if (!at.seen) faults.push(`“${at.name}” has the focus out of sight`)
  }
  const reached = new Set(order.map(({ name }) => name)).size
  if (reached < Math.min(wanted, MOST) && order.length < wanted) faults.push(`Tab reached ${reached} of ${wanted} controls`)
  return { order: order.map(({ name }) => name), faults }
}
