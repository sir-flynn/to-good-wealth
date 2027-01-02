// What a thumb needs of a page, for the tools that play on a phone: everything can be reached, is big enough, and is not under something else.
import assert from 'node:assert/strict'

export const THUMB = 44
export const MARK = 24 // the question marks beside figures stand closer together than thumbs, and a miss only explains the line beside it

/** Runs in the page, on the sheet that is open or else on everything. Whatever scrolls is put back where it was. */
export function faults({ thumb, mark }) {
  const found = []
  const root = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.getElementById('root')
  const seen = (element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && element.getBoundingClientRect().width > 1
  const boxes = [...root.querySelectorAll('*')].filter((box) => /auto|scroll/.test(getComputedStyle(box).overflowY) && box.scrollHeight > box.clientHeight + 1)
  const places = boxes.map((box) => box.scrollTop)
  const stuck = (box) => [...box.querySelectorAll('*')].filter((row) => getComputedStyle(row).position === 'sticky' && getComputedStyle(row).bottom !== 'auto' && row.querySelector('button'))
  for (const control of root.querySelectorAll('button, input, summary, a[href]')) {
    const target = /radio|checkbox/.test(control.type) ? control.closest('label') ?? control : control
    if (!seen(target) || control.matches(':disabled, p a, li a, dd a')) continue // links within a sentence are as big as its words
    const name = `“${(control.ariaLabel || target.innerText || control.type).trim().replace(/\s+/g, ' ').slice(0, 60)}”`
    const box = boxes.findLast((one) => one.contains(target))
    if (box) {
      target.scrollIntoView({ block: 'center' })
      for (const row of stuck(box)) if (!row.contains(target)) box.scrollTop += Math.max(0, target.getBoundingClientRect().bottom + 14 - row.getBoundingClientRect().top)
    }
    const { x, y, width, height } = target.getBoundingClientRect()
    const [middle, centre] = [x + width / 2, y + height / 2]
    const mine = (left, top) => {
      const hit = document.elementFromPoint(left, top)
      return Boolean(hit) && (target.contains(hit) || hit.closest('label')?.control === control)
    }
    if (!mine(middle, centre)) {
      found.push(`${name} cannot be reached`)
      continue
    }
    const reach = (right, down) => {
      let far = 0
      while (far < 60 && mine(middle + right * (far + 1), centre + down * (far + 1))) far++
      return far
    }
    const across = reach(-1, 0) + reach(1, 0) + 1
    const tall = reach(0, -1) + reach(0, 1) + 1
    const least = /^What is /.test(control.ariaLabel ?? '') ? mark : thumb
    if (across < least - 1 || tall < least - 1) found.push(`${name} is ${across} by ${tall}px`)
    if (/^(text|number|tel|search)$/.test(control.type) && parseFloat(getComputedStyle(control).fontSize) < 16) found.push(`${name} has letters so small that an iPhone zooms in on it`)
  }
  boxes.forEach((box, i) => { box.scrollTop = places[i] })
  if (scrollX || scrollY) found.push('the page itself has scrolled')
  return found
}

/** The page may be in the middle of changing, so something is wrong only if it still is a moment later. */
export async function checkTouch({ page }, where) {
  let found
  for (let tries = 0; tries < 3; tries++) {
    if (tries) await page.waitForTimeout(400)
    found = await page.evaluate(faults, { thumb: THUMB, mark: MARK })
    if (!found.length) return
  }
  assert.fail(`${where}, for a thumb: ${found.join('; ')}`)
}
