// What is made for the graphics card when a game begins and when the picture changes its level, and whether anybody has to wait for it: npm run levels
// It fails when a shader is used or deleted before it is ready, when the last picture stays while the next level is made ready, or when none
// follows once that is shown. Before it goes through the levels it goes up to High, or from there down to Medium, and back before that is ready.
//   --levels low,medium,...   the levels to go through, one after the other
//   --no-back                 leaves out that first step
//   --stuck 60                the card never says of every 60th shader that it is ready, and the picture has to come all the same. This takes minutes
//   --no-game                 stays on the first page
//   --page <folder>           a page already built
//   --size 1440x900           the window
//   --card d3d11              on a real graphics card (d3d11 on Windows, metal on a Mac, gl-egl on Linux), in a window that is seen. The times are then
//                             those of this machine, and it also fails when the picture stands still or the page does not answer for too long
//   --browser msedge          with --card, a browser installed on this machine (msedge or chrome) instead of the one Playwright fetches
//   --slow 50                 also names every call to the graphics card that took this many milliseconds or more, and who made it
//   --names                   says which shaders were made, in this order
//   --most 250                with --card, how many milliseconds the picture may stand still; the page always has to answer within 100
// Without --card everything is drawn on the processor, whose times say nothing, and a card is imitated that takes --shader 150 milliseconds for each.
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { launch } from './browsers.mjs'
import { NAMES } from './names.mjs'
import { watchMaking } from './levels/watchMaking.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'

const PATIENCE = 180_000
/** No processor is so slow that it draws nothing for so long. */
const STOPPED = 30_000
const LEVELS = ['low', 'medium', 'high', 'ultra']
const ANSWER_MS = 100
/** After a change of level, things that were held back until then still arrive. */
const SETTLED = 1500

const { values: wanted } = parseArgs({
  allowNegative: true,
  options: {
    levels: { type: 'string', default: 'low,medium,low,high' }, game: { type: 'boolean', default: true }, back: { type: 'boolean', default: true }, stuck: { type: 'string', default: '0' }, page: { type: 'string' }, size: { type: 'string', default: '480x300' },
    card: { type: 'string' }, browser: { type: 'string' }, slow: { type: 'string', default: '0' }, names: { type: 'boolean' }, most: { type: 'string', default: '250' }, shader: { type: 'string', default: '150' },
  },
})
const levels = wanted.levels.split(',')
if (!levels.every((level) => LEVELS.includes(level))) throw new Error(`The levels are ${LEVELS.join(', ')}`)
const shaderMs = wanted.card ? 0 : Number(wanted.shader)
const stuck = shaderMs ? Number(wanted.stuck) : 0
const [width, height] = wanted.size.split('x').map(Number)

const open = () => (wanted.card ? chromium.launch({ headless: false, channel: wanted.browser, args: [`--use-angle=${wanted.card}`, '--ignore-gpu-blocklist', '--enable-gpu'] }) : launch('chromium'))
const problems = []
/** Whether the browser can say when a shader is ready. Where it cannot, somebody has to ask too soon, and one shader at a time is as well as it can be done. */
let tells = true

/** Does something and says what was made for it. */
async function watch(page, what, act, done, goesOn = false) {
  // how long this machine takes between two pictures when nothing else goes on, which may be seconds
  await page.evaluate(() => window.making.start())
  await sleep(SETTLED)
  const usual = await until(() => page.evaluate(() => window.making.now.drawn >= 5 && window.making.read().stillMs), 'a few pictures', PATIENCE)
  await page.evaluate(() => window.making.start())
  const began = Date.now()
  await act()
  await done()
  const took = Date.now() - began
  const sofar = await page.evaluate(() => window.making.now.drawn)
  await sleep(SETTLED)
  await until(() => page.evaluate((before) => window.making.now.drawn > before, sofar), `a picture once this was done: ${what}`, STOPPED)
  const { shaders, made, early, dropped, shapes, shapeBytes, pictures, drawn, beside, stillMs, pageMs, slow } = await page.evaluate(() => window.making.read())
  console.log(`${what}: ready after ${(took / 1000).toFixed(1)} s, with ${drawn} pictures drawn meanwhile, ${beside} of them while shaders were made. ${shaders} shaders, ${shapes} shapes of ${(shapeBytes / 1e6).toFixed(1)} MB, ${pictures} pictures handed over`)
  console.log(`  the picture stood still for ${Math.round(stillMs)} ms at most, where ${Math.round(usual)} ms is usual, and the page did not answer for ${Math.round(pageMs)} ms`)
  if (wanted.names) for (const each of made) console.log(`    made: ${each}`)
  for (const each of slow) console.log(`    ${each}`)
  if (tells) for (const each of new Set(early)) problems.push(`${what}: a shader was used before it was ready: ${each}`)
  if (tells) for (const each of new Set(dropped)) problems.push(`${what}: a shader was deleted before it was ready: ${each}`)
  if (goesOn && shaders * shaderMs > usual * 3 && !beside) problems.push(`${what}: the old picture was not drawn while the shaders of the next were made`)
  // as long as it takes to make a third of the shaders, and never less than a slow processor may need for a few pictures
  const most = wanted.card ? Number(wanted.most) : Math.max(2000, (shaders * shaderMs) / 3, usual * 4)
  if (stillMs > most) problems.push(`${what}: the picture stood still for ${Math.round(stillMs)} ms`)
  if (wanted.card && pageMs > ANSWER_MS) problems.push(`${what}: the page did not answer for ${Math.round(pageMs)} ms`)
}

const work = workFolder('tgw-levels-')
let server
let browser
try {
  server = await startServer({ page: wanted.page ? resolve(wanted.page) : buildPage(work.path), work: work.path })
  browser = await open()
  const page = await (await browser.newContext({ viewport: { width, height } })).newPage()
  page.setDefaultTimeout(PATIENCE)
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') problems.push(message.text().slice(0, 300)) })
  await page.addInitScript(watchMaking, { shaderMs, slowMs: Number(wanted.slow), stuck })
  await page.addInitScript((quality) => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true }, version: 0 })), levels[0])
  await page.goto(server.url)
  await until(() => page.evaluate(() => window.making.now.drawn > 5), 'the first pictures', PATIENCE)
  await sleep(SETTLED)
  console.log(await page.evaluate(() => {
    const gl = document.createElement('canvas').getContext('webgl2')
    return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
  }))

  tells = await page.evaluate(() => document.createElement('canvas').getContext('webgl2').getExtension('KHR_parallel_shader_compile') !== null)
  if (!tells) console.log('This browser cannot say when a shader is ready, so only the times are judged.')

  if (wanted.game) {
    const press = (name) => page.evaluate((words) => [...document.querySelectorAll('button')].find((button) => button.textContent.includes(words)).click(), name) // the window may be too small to show it
    await page.getByLabel('Your name').fill('Ada')
    await watch(page, 'into the lobby', () => press('Create a game'), () => page.getByRole('button', { name: NAMES.addBot }).waitFor())
    await press('Add a bot')
    await sleep(6000) // the dreams and the pictures of the pieces
    await watch(page, 'a game begins', () => press('Start the game'), async () => {
      await page.getByRole('region', { name: /move$/ }).waitFor({ state: 'attached' })
      await sleep(4000)
    })
  }

  const openChoices = async () => {
    await page.evaluate(() => document.querySelector('button[aria-label^=Settings]').click())
    await page.locator('input[name=quality]').first().waitFor({ state: 'attached' })
  }
  const choose = (level) => page.locator('input[name=quality]').nth(1 + LEVELS.indexOf(level)).evaluate((input) => input.click())
  if (wanted.back) {
    const last = levels[0]
    const other = last === 'high' ? 'medium' : 'high'
    await openChoices()
    await watch(page, `to ${other} and back to ${last} before it is ready`, async () => {
      const before = await page.evaluate(() => window.making.now.shaders)
      await choose(other)
      await until(() => page.evaluate((had) => window.making.now.shaders > had + 2, before), `the first shaders of ${other}`, PATIENCE)
      const begun = await page.evaluate(() => window.making.now.shaders)
      await choose(last)
      await page.keyboard.press('Escape')
      // nothing on the page says when the last level stands again, but then no shader is made any more
      let [made, quiet] = [-1, 0]
      await until(async () => {
        const { shaders, unready } = await page.evaluate(() => window.making.read())
        quiet = shaders === made && (!unready || stuck) ? quiet + 1 : 0
        made = shaders
        return quiet > 40
      }, `${last} to be ready again`, PATIENCE)
      console.log(`${made - begun} shaders were still begun after the change of mind`)
    }, async () => {
      const shown = await page.evaluate(() => document.querySelector('[data-level]')?.dataset.level)
      if (shown !== last) problems.push(`${other} was shown after the change of mind`)
    })
  }

  for (const level of levels.slice(1)) {
    await openChoices()
    await watch(page, `to ${level}`, async () => {
      await choose(level)
      await page.keyboard.press('Escape')
    }, () => until(() => page.evaluate((shown) => document.querySelector('[data-level]')?.dataset.level === shown, level), `${level} to be shown`, PATIENCE), true)
  }
  for (const problem of problems) console.error(problem)
  if (problems.length) process.exitCode = 1
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
