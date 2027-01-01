// What can be wrong with a moment on the table, found in the page itself. `faults` in tools/touch.mjs looks at the buttons, and this at everything else.

/** Runs in the page. */
export function wrongs() {
  const SMALLEST = 14
  const found = []
  const open = [...document.querySelectorAll('dialog[open]')].at(-1)
  const root = open ?? document.getElementById('root')
  const seen = (element) => element.checkVisibility({ visibilityProperty: true, opacityProperty: true }) && !element.closest('[aria-hidden="true"] svg, svg')
  const box = (element) => element.getBoundingClientRect()
  const short = (words) => `“${words.trim().replace(/\s+/g, ' ').slice(0, 50)}”`

  /** Whatever scrolls around something, or nothing. */
  const scroller = (element) => { for (let at = element; at && at !== root.parentElement; at = at.parentElement) if (/auto|scroll/.test(getComputedStyle(at).overflowY) && at.scrollHeight > at.clientHeight + 1) return at; return null }
  const colour = (text) => (text.match(/[\d.]+/g) ?? [0, 0, 0, 0]).map(Number)
  const channel = (n) => (n / 255 <= 0.04045 ? n / 255 / 12.92 : ((n / 255 + 0.055) / 1.055) ** 2.4)
  const light = ([r, g, b]) => 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
  /** What is behind something, as long as that is one flat colour. */
  const behind = (element) => {
    for (let at = element; at; at = at.parentElement) {
      const { backgroundColor, backgroundImage } = getComputedStyle(at)
      const painted = colour(backgroundImage.match(/rgba?\([^)]+\)(?!.*rgba?\()/)?.[0] ?? '')
      if (backgroundImage !== 'none' && painted.length > 2 && (painted[3] ?? 1) === 1) return painted
      const flat = colour(backgroundColor)
      if ((flat[3] ?? 1) === 1 && flat.length > 2) return flat
    }
    return colour(getComputedStyle(document.documentElement).backgroundColor)
  }

  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT)
  for (let node = walker.nextNode(); node; node = walker.nextNode()) {
    const element = node.parentElement
    const words = node.data
    if (!words.trim() || /^(STYLE|SCRIPT)$/.test(element.tagName) || !seen(element)) continue
    const style = getComputedStyle(element)
    if (element.matches('[aria-label^="What is "]')) continue // the question mark, whose button is looked at elsewhere
    if (style.clipPath !== 'none' || element.closest('[style*="clip-path"]')) continue // for a screen reader alone
    const range = document.createRange()
    range.selectNodeContents(node)
    const rects = [...range.getClientRects()].filter(({ width }) => width > 0)
    if (!rects.length) continue
    const said = (element.closest('button[aria-label]') ?? element.closest('li')?.querySelector('button[aria-label]'))?.ariaLabel ?? ''
    const button = element.closest('button, li') ?? element
    /** Cut on purpose, with a mark that says so, and with all of it in the name of its button. */
    const meant = () => { for (let at = element; at && at !== button; at = at.parentElement) { const { webkitLineClamp, textOverflow } = getComputedStyle(at); if (webkitLineClamp !== 'none' || textOverflow === 'ellipsis') return true } return false }
    const whole = (Boolean(element.closest('[aria-hidden="true"]')) || said.replace(/\s+/g, ' ').includes(words.trim().replace(/\s+/g, ' '))) && meant()

    const size = parseFloat(style.fontSize)
    if (size < SMALLEST) found.push(`${short(words)} is ${size}px`)
    const [low, high] = [light(colour(style.color)), light(behind(element))].sort((a, b) => a - b)
    const contrast = (high + 0.05) / (low + 0.05)
    const shut = element.closest(':disabled')
    if (!shut && contrast < (size >= 24 || (size >= 18.66 && Number(style.fontWeight) >= 700) ? 3 : 4.5)) found.push(`${short(words)} is too pale, ${contrast.toFixed(1)} to 1`)

    // what is said beside a card lies over the board, so it brings its own ground. The answers to a letter are buttons, and stand on the table
    const move = element.closest('#current-move')
    if (move && !element.closest('button')) {
      let at = element
      while (at !== move && (colour(getComputedStyle(at).backgroundColor)[3] ?? 1) === 0 && getComputedStyle(at).backgroundImage === 'none') at = at.parentElement
      if (at === move) found.push(`${short(words)} has no ground of its own`)
    }

    const around = scroller(element)
    for (const rect of rects) {
      if (!around && (rect.left < -1 || rect.top < -1 || rect.right > innerWidth + 1 || rect.bottom > innerHeight + 1)) { found.push(`${short(words)} is outside the window`); break }
    }
    for (let at = element; at && at !== root.parentElement && !whole; at = at.parentElement) {
      const look = getComputedStyle(at)
      if (/auto|scroll/.test(look.overflowY)) break
      if (look.overflowX === 'visible' && look.overflowY === 'visible') continue
      const edge = box(at)
      if (rects.some(({ left, top, right, bottom }) => left < edge.left - 1 || right > edge.right + 1 || top < edge.top - 3 || bottom > edge.bottom + 3)) { found.push(`${short(words)} is cut`); break }
    }
    if (!around && !whole) {
      const { left, right, top, bottom } = rects[0]
      const hit = document.elementFromPoint((left + right) / 2, (top + bottom) / 2)
      if (hit && !element.contains(hit) && !hit.contains(element)) found.push(`${short(words)} is under something else`)
    }
  }

  // the tabs beside a sheet stand on its cover, and not among whatever lies behind it
  for (const tab of (open?.dataset.tabs === 'right' && open.querySelectorAll('[role=tab]')) || []) {
    const { right, top, bottom } = box(tab)
    const beside = document.elementFromPoint(right + 4, (top + bottom) / 2)
    if (!beside || beside === open || !open.contains(beside)) found.push(`the tab ${short(tab.innerText)} has the table behind it`)
  }

  // an answer or a figure is never scrolled to, whatever gives way
  const card = open ? null : document.querySelector('#current-move article')
  const laid = card?.parentElement // with the answers to a letter, which stand below it, and without what is asked above a card
  const edge = laid && box(laid)
  const asked = laid?.closest('[data-card]')?.querySelector(':scope > :not(p) ~ div > [data-paper]') // then a paper may scroll as a whole: src/ui/table/room.css
  for (const part of laid?.querySelectorAll('button, dl, [class*="figures"]') ?? []) {
    const at = box(part)
    if (part.closest('[class*="words"]') || (asked && scroller(part))) continue
    if (at.top < edge.top - 1 || at.bottom > edge.bottom + 1) found.push(`${short(part.innerText)} is outside its card`)
    else if (part.matches('button') && !part.contains(document.elementFromPoint((at.left + at.right) / 2, (at.top + at.bottom) / 2))) found.push(`${short(part.innerText)} has to be scrolled to`)
  }
  if (document.querySelectorAll('.button-primary:not([aria-disabled])').length > 1) found.push('more than one solid button')
  if (document.documentElement.scrollWidth > innerWidth) found.push('the page can be scrolled sideways')
  return [...new Set(found)]
}

/** Runs in the page: where each thing stands, by the names of ui/table/places.ts. */
export function boxes() {
  const at = {}
  const put = (name, element) => { const { left, top, right, bottom } = element.getBoundingClientRect(); at[name] = [left, top, right, bottom].map((n) => Math.round(n * 10) / 10) }
  for (const one of document.querySelectorAll('[data-thing]')) put(one.dataset.thing, one)
  for (const one of document.querySelectorAll('li[data-seat]')) put(`seat ${one.dataset.seat}`, one)
  const move = document.getElementById('current-move')
  if (move) put(move.querySelector('article') ? 'card' : 'dice', move)
  const sheet = document.querySelector('dialog[open]')
  if (sheet) put('sheet', sheet)
  return at
}
