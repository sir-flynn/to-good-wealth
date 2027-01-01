// Changes the size of the board and the number of its dots, again and again on every level, and sees that nobody is ever shown an empty one: npm run resize
// Whoever changes the size of a canvas wipes it. So whenever that happens the canvas is read back at the end of the same turn, which is before the
// browser can show it, and must be full. It is drawn on the processor.
//   --page <folder>   a page already built
//   --levels <names>  the levels to go through, such as low,high,low
import assert from 'node:assert/strict'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { launch } from './browsers.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'

const PATIENCE = 180_000 // a new level has all its shaders made on the processor
const LEVELS = ['low', 'medium', 'high', 'ultra']
/** Width, height and how many dots the screen has for each point of the page. The first panel takes 348 points of the width, or 625 of the height. */
const SCREENS = [[760, 260, 1], [760, 260, 1.5], [700, 300, 1.5], [700, 300, 0.75], [300, 860, 1], [840, 240, 1.25], [760, 260, 1]]
const LASTING = [[800, 280, 1], [720, 320, 1]]
const { values: { page: built, levels: named } } = parseArgs({ options: { page: { type: 'string' }, levels: { type: 'string' } } })
const through = named?.split(',') ?? [...LEVELS, ...LEVELS.toReversed()]
assert(through.every((level) => LEVELS.includes(level)), `The levels are ${LEVELS.join(', ')}`)

/** Before anything of the page runs: notes each time that the board is wiped, and whether it was full again when that turn was over. */
function watchCanvas() {
  const seen = window.wipes = []
  /** For how long the canvas had nothing on it, at the longest. */
  window.emptyMs = 0
  const drawnTo = new WeakMap()
  const wipedAt = new WeakMap()
  const card = WebGL2RenderingContext.prototype
  const { bindFramebuffer } = card
  card.bindFramebuffer = function (target, buffer) {
    if (target !== this.READ_FRAMEBUFFER) drawnTo.set(this, buffer)
    return bindFramebuffer.call(this, target, buffer)
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) {
    const draw = card[name]
    card[name] = function (...what) {
      if (!drawnTo.get(this) && wipedAt.has(this.canvas)) {
        window.emptyMs = Math.max(window.emptyMs, performance.now() - wipedAt.get(this.canvas))
        wipedAt.delete(this.canvas)
      }
      return draw.apply(this, what)
    }
  }
  const boards = new WeakSet()
  const get = HTMLCanvasElement.prototype.getContext
  HTMLCanvasElement.prototype.getContext = function (kind, ...how) {
    const context = get.call(this, kind, ...how)
    if (kind === 'webgl2') boards.add(this)
    return context
  }
  /** The share of the dots with nothing on them, and how many colours there are. */
  const read = (canvas) => {
    const gl = canvas.getContext('webgl2')
    const { drawingBufferWidth: width, drawingBufferHeight: height } = gl
    const dots = new Uint8Array(width * height * 4)
    const [from, packed] = [gl.getParameter(gl.READ_FRAMEBUFFER_BINDING), gl.getParameter(gl.PIXEL_PACK_BUFFER_BINDING)]
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, null)
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, dots)
    gl.bindFramebuffer(gl.READ_FRAMEBUFFER, from)
    gl.bindBuffer(gl.PIXEL_PACK_BUFFER, packed)
    let empty = 0
    const colours = new Set()
    for (let i = 0; i < dots.length; i += 4) {
      if (!dots[i + 3]) empty++
      colours.add((dots[i] << 16) | (dots[i + 1] << 8) | dots[i + 2])
    }
    return { width, height, empty: empty / (dots.length / 4), colours: colours.size }
  }
  const waiting = new Set()
  for (const side of ['width', 'height']) {
    const { get, set, ...rest } = Object.getOwnPropertyDescriptor(HTMLCanvasElement.prototype, side)
    Object.defineProperty(HTMLCanvasElement.prototype, side, {
      ...rest, get,
      set(dots) {
        set.call(this, dots)
        if (!boards.has(this) || !this.closest('[role=img]') || !window.watching) return
        if (!wipedAt.has(this)) wipedAt.set(this, performance.now())
        if (waiting.has(this)) return
        waiting.add(this)
        queueMicrotask(() => {
          waiting.delete(this)
          seen.push(read(this))
        })
      },
    })
  }
}

const work = workFolder('tgw-resize-')
let server
let browser
try {
  server = await startServer({ page: built ? resolve(built) : buildPage(work.path), work: work.path })
  browser = await launch('chromium')
  const context = await browser.newContext({ viewport: { width: SCREENS[0][0], height: SCREENS[0][1] }, reducedMotion: 'no-preference' })
  await context.addInitScript(watchCanvas)
  await context.addInitScript((level) => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: level, muted: true }, version: 0 })), through[0])
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text().slice(0, 300)) })
  const screen = await context.newCDPSession(page)
  const change = ([width, height, deviceScaleFactor]) => screen.send('Emulation.setDeviceMetricsOverride', { width, height, deviceScaleFactor, mobile: false })
  await page.goto(server.url)
  const wiped = () => page.evaluate(() => window.wipes.length)
  await page.locator('[role=img] canvas').waitFor()
  await sleep(8000) // the first picture is not what this is about
  await page.evaluate(() => { window.watching = true })

  for (const [turn, level] of through.entries()) {
    const before = await wiped()
    // pressed in the page, since the window is too small here for the whole sheet
    await page.evaluate(() => document.querySelector('button[aria-label^=Settings]').click())
    await page.locator('input[name=quality]').nth(1 + LEVELS.indexOf(level)).evaluate((choice) => choice.click())
    await page.keyboard.press('Escape')
    // some changes fall while the level is still being made ready, and others once it is there
    for (const round of [0, 1, 2]) {
      for (const to of SCREENS) {
        await change(to)
        await sleep(round ? 400 : 40)
      }
      await sleep(round ? 500 : 5000)
    }
    // a slow machine may have seen none of these, so the last is one that stays, and is another each time
    const [width, height, dots] = LASTING[turn % 2]
    await change([width, height, dots])
    await until(async () => (await wiped()) > before && page.evaluate(([shape]) => {
      const canvas = document.querySelector('[role=img] canvas')
      const { clientWidth, clientHeight } = canvas.closest('[role=img]')
      return innerWidth === shape && Math.abs(canvas.width / canvas.height - clientWidth / clientHeight) < 0.03
    }, [width]), `the board to be drawn in its last size on ${level}`, PATIENCE)
    const looks = (await page.evaluate(() => window.wipes)).slice(before)
    const empty = looks.filter((look) => look.empty > 0 || look.colours < 50)
    console.log(`${level}: ${looks.length} changes of size, ${empty.length} of them left the board empty, and ${Math.round(await page.evaluate(() => { const most = window.emptyMs; window.emptyMs = 0; return most }))} ms went by at most before it was full`)
    if (empty.length) problems.push(`${level}: ${JSON.stringify(empty[0])}`)
  }
  assert.deepEqual(problems, [])
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
