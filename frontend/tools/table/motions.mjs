// Looks at everything that moves on the table, a picture at a time, with the clock held still: npm run table -- --motion [words in a name]
// It fails when anything but transform and opacity moves, when something takes longer than the rules give it or stays behind, when less motion still
// moves something, and when a press in the middle of it is lost. With TABLE_PICTURES each movement is one picture of its frames beside each other.
import { join } from 'node:path'

const SIZES = [[1366, 768], [390, 844], [844, 390]]
const FRAMES = [0, 40, 80, 130, 200, 300, 420, 560, 720, 900, 1200, 1500]
const MOVES = new Set(['transform', 'opacity'])
const CALM = 200 // the longest fade in place of a movement

/** Runs in the page: what has just begun to move, held still. */
function hold() {
  const all = document.getAnimations().filter(({ effect }) => !(effect.target.closest('[data-strip]')))
  window.held = all
  for (const one of all) one.pause()
  const frames = all.flatMap(({ effect }) => effect.getKeyframes())
  return {
    what: [...new Set(frames.flatMap((frame) => Object.keys(frame)))].filter((name) => !['offset', 'computedOffset', 'easing', 'composite'].includes(name)),
    far: frames.some(({ transform }) => transform && transform !== 'none'),
    ends: Math.max(0, ...all.map(({ effect }) => effect.getComputedTiming().endTime)),
    count: all.length,
  }
}

const left = () => document.querySelectorAll('[data-under] > *, main > div[style*=fixed], [data-copy]').length
const wait = (page, ms = 30) => page.evaluate((time) => new Promise((done) => setTimeout(done, time)), ms)

/** The first thing with these words that can be pressed, and that is where a hand would find it. */
async function press(page, words) {
  await page.evaluate((name) => {
    const on = [...document.querySelectorAll('button')].filter((one) => one.checkVisibility()).findLast((one) => (one.getAttribute('aria-label') ?? one.textContent).includes(name))
    if (!on) throw new Error(`There is no “${name}” to press`)
    const { left, top, width, height } = on.getBoundingClientRect()
    const where = { bubbles: true, clientX: left + width / 2, clientY: top + height / 2, detail: 1 }
    on.dispatchEvent(new PointerEvent('pointerdown', where))
    on.dispatchEvent(new PointerEvent('pointerup', where))
    on.dispatchEvent(new MouseEvent('click', where))
  }, words)
}

async function lookAt(page, { name, to = [], press: presses = [], most, only }, { calm, width, pictures }) {
  if (only && only !== (width > 1000 ? 'laptop' : width < 600 ? 'upright' : 'side')) return []
  const faults = []
  await page.evaluate((each) => window.begin(each), name)
  await wait(page, 350)
  const steps = [...to.map((state) => () => page.evaluate((next) => window.change(next), state)), ...presses.map((words) => () => press(page, words))]
  for (const step of steps.slice(0, -1)) { await step(); await wait(page, 1700) }
  await steps.at(-1)()
  await wait(page)
  const { what, far, ends, count } = await page.evaluate(hold)
  const wrong = what.filter((each) => !MOVES.has(each))
  if (wrong.length) faults.push(`moves ${wrong.join(' and ')}`)
  if (ends > (calm ? CALM : most)) faults.push(`takes ${Math.round(ends)} ms of ${calm ? CALM : most}`)
  if (calm && far) faults.push('moves something with less motion')
  if (!calm && !count) faults.push('does not move')
  const shots = []
  if (pictures && !calm) for (const time of FRAMES.filter((each) => each < ends + 60)) {
    await page.evaluate((now) => { for (const one of window.held) if (one.playState !== 'finished' && one.playState !== 'idle') { if (now >= one.effect.getComputedTiming().endTime) one.finish(); else one.currentTime = now } }, time)
    await page.evaluate(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))) // or the picture is of the time before
    shots.push([time, (await page.screenshot()).toString('base64')])
  }
  await page.evaluate(() => { for (const one of window.held) if (one.playState === 'paused') one.play() })
  await wait(page, calm ? 300 : ends + 100)
  const behind = await page.evaluate(left)
  if (behind) faults.push(`leaves ${behind} behind`)
  if (shots.length) await together(page.context(), shots, width, join(pictures, `motion ${name} ${width}`.replace(/[^\w]+/g, '-') + '.png'))
  return faults
}

/** All frames of a movement in one picture, in the order they come. */
async function together(context, shots, width, path) {
  const sheet = await context.newPage()
  const [across, wide] = width > 1000 ? [3, 640] : width > 600 ? [3, 560] : [6, 300]
  await sheet.setViewportSize({ width: across * (wide + 8), height: 600 })
  await sheet.setContent(`<body style="margin:0;background:#888;display:flex;flex-wrap:wrap;gap:8px;font:16px sans-serif">${shots.map(([time, image]) => `<div>${time} ms<br><img width="${wide}" src="data:image/png;base64,${image}"></div>`).join('')}</body>`)
  await sheet.screenshot({ path, fullPage: true })
  await sheet.close()
}

/** Somebody quick, who presses an answer while the card is still on its way. */
async function early(page) {
  const faults = []
  for (const after of [0, 60, 150]) {
    await page.evaluate(() => window.begin('a card is dealt'))
    await wait(page, 350)
    await page.evaluate(() => window.change(window.motions.find(({ name }) => name === 'a card is dealt').to[0]))
    await wait(page, after)
    const spot = await page.evaluate((at) => {
      const on = [...document.querySelectorAll('#current-move button')].findLast((one) => one.textContent === 'Leave it' || one.textContent === 'Walk away') ?? [...document.querySelectorAll('#current-move [data-paper] button.button')].at(-1)
      const { left, top, width, height } = on.getBoundingClientRect()
      return [left + width / 2, top + (at > 100 ? 3 : height / 2)] // by its very edge, which moves from under a finger first, as soon as it is slow enough to aim at that
    }, after)
    await page.mouse.move(...spot)
    await page.mouse.down()
    await wait(page, 60)
    await page.mouse.up()
    await wait(page, 20)
    if (!(await page.evaluate(() => window.sent.length))) faults.push(`a press ${after} ms after the card came is lost`)
    if (await page.evaluate(() => document.getAnimations().length)) faults.push(`a press ${after} ms after the card came does not end it`)
  }
  return faults
}

/** Many messages at once, as after a slow line, and a page that nobody looks at. Neither leaves more to move than the last message does. */
async function crowded(page) {
  const faults = []
  const count = async (hidden) => {
    await page.evaluate(() => window.begin('a card goes aside'))
    await wait(page, 350)
    return page.evaluate(async (away) => {
      const { from, to: [next] } = window.motions.find(({ name }) => name === 'a card goes aside')
      if (away) Object.defineProperty(document, 'hidden', { configurable: true, get: () => true })
      const counts = []
      for (const state of [next, from, next, from, next, from, next]) {
        window.change({ ...state, log: [] })
        await new Promise((done) => setTimeout(done, 15))
        counts.push(document.querySelectorAll('[data-copy]').length)
      }
      delete document.hidden
      return counts
    }, hidden)
  }
  const [first, ...more] = await count(false)
  if (more.some((left) => left > first + 4)) faults.push(`many messages pile up what moves: ${[first, ...more]}`)
  const unseen = await count(true)
  if (unseen.some(Boolean)) faults.push(`a page in the background goes on moving things: ${unseen}`)
  return faults
}

/** Everything that is wrong with what moves, in words. */
export async function lookAtMotions(browser, url, { wanted = '', pictures } = {}) {
  const found = await Promise.all(SIZES.flatMap(([width, height]) => [false, true].map(async (calm) => {
    const context = await browser.newContext({ viewport: { width, height }, reducedMotion: calm && width < 1000 ? 'reduce' : 'no-preference', hasTouch: width < 960 })
    const page = await context.newPage()
    const faults = []
    page.on('pageerror', (error) => faults.push(error.message))
    await page.goto(url)
    await page.waitForFunction(() => window.motions)
    if (calm) await page.evaluate(() => window.calm()) // on a laptop by the settings alone, and on a phone by the system too
    const list = (await page.evaluate(() => window.motions)).filter(({ name }) => name.includes(wanted))
    for (const motion of list) faults.push(...(await lookAt(page, motion, { calm, width, pictures })).map((fault) => `${motion.name}: ${fault}`))
    if (!calm && !wanted) faults.push(...await early(page), ...await crowded(page))
    await context.close()
    return faults.map((fault) => `${fault}, ${width}x${height}${calm ? ' with less motion' : ''}`)
  })))
  return found.flat()
}
