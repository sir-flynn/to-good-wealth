// How quickly the board appears and what it costs to draw, on this machine's own graphics card: npm run measure
//   --starts 10       how often to open the page at each level, each time in a new browser that has kept nothing
//   --levels low,...  which levels; all four unless told
//   --page <folder>   a built page. Without it the page is built first. Give it twice to compare two builds, the older one first:
//                     they take turns, so whatever else the computer is doing slows both, and the command fails if the second is slower
//   --out <file>      keeps everything that was measured
//   --stills <folder> keeps what was on the screen at the last start of each level
//   --quiet 50        before each start, waits up to three minutes for the processor to be less than half busy
// The page comes from this computer, so the time a download takes is left out. MEASURE_ANGLE says how to draw: d3d11, metal, gl-egl.
import { writeFileSync } from 'node:fs'
import { platform } from 'node:os'
import { join } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { total } from './measure/downloads.mjs'
import { busyness, quieter } from './measure/quiet.mjs'
import { isSlower, summary } from './measure/spread.mjs'
import { watchDrawing } from './measure/watchDrawing.mjs'
import { NAMES } from './names.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'

const PATIENCE = 180_000
const SETTLED = 6000 // after which the dreams have been sculpted and the later downloads are in
const VIEW = { width: 1440, height: 900 }
const { MEASURE_ANGLE: angle = platform() === 'win32' ? 'd3d11' : platform() === 'darwin' ? 'metal' : 'gl-egl' } = process.env
const { values: wanted } = parseArgs({
  options: { starts: { type: 'string', default: '10' }, levels: { type: 'string', default: 'low,medium,high,ultra' }, page: { type: 'string', multiple: true, default: [] }, out: { type: 'string' }, stills: { type: 'string' }, quiet: { type: 'string' } },
})

async function pictures(page) {
  await page.evaluate(() => { window.drawing.pictures.length = 0 })
  await until(() => page.evaluate(() => window.drawing.pictures.length >= 40), 'forty pictures', PATIENCE)
  const all = await page.evaluate(() => window.drawing.pictures)
  return { triangles: summary(all.map((p) => p.triangles)), calls: summary(all.map((p) => p.calls)) }
}

/** Sits down with a bot, so that the whole board is out, with its pieces and six dreams. */
async function startGame(page) {
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await page.getByRole('button', { name: NAMES.create }).click()
  await page.getByRole('button', { name: NAMES.addBot }).click()
  await page.getByRole('button', { name: NAMES.start }).click()
  await page.getByRole('region', { name: NAMES.move }).waitFor()
  await sleep(SETTLED * 2)
}

async function open({ page: built, url }, level, play) {
  const browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--ignore-gpu-blocklist', '--enable-gpu'] })
  try {
    const page = await browser.newPage({ viewport: VIEW })
    page.setDefaultTimeout(PATIENCE)
    const fetched = []
    page.on('requestfinished', (request) => { if (request.url().startsWith(url)) fetched.push({ address: request.url(), at: Date.now() }) })
    await page.addInitScript(watchDrawing)
    await page.addInitScript((quality) => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true }, version: 0 })), level)
    const load = busyness()
    await page.goto(url)
    await page.waitForFunction(() => window.drawing.first)
    const still = async (when) => {
      if (play && wanted.stills) await page.screenshot({ path: join(wanted.stills, `${level}-${when}.png`) }) // makes the folder too
    }
    const [panel, picture, began] = await page.evaluate(() => [performance.getEntriesByName('first-contentful-paint')[0]?.startTime ?? 0, window.drawing.first, performance.timeOrigin])
    const found = { panel, picture, busy: load() }
    await still('first')
    await sleep(SETTLED)
    const addresses = (list) => total(built, list.map(({ address }) => address))
    found.before = addresses(fetched.filter(({ at }) => at <= began + picture))
    found.after = addresses(fetched)
    found.graphics = await page.evaluate(() => {
      const gl = document.createElement('canvas').getContext('webgl2')
      return gl.getParameter(gl.getExtension('WEBGL_debug_renderer_info')?.UNMASKED_RENDERER_WEBGL ?? gl.RENDERER)
    })
    if (play) {
      found.waiting = await pictures(page)
      await still('waiting')
      await startGame(page)
      found.playing = await pictures(page)
      await still('playing')
      found.game = addresses(fetched)
    }
    return found
  } finally {
    await browser.close()
  }
}

const seconds = (values) => {
  const { least, middle, most, spread } = summary(values.map((ms) => ms / 1000))
  return `${middle.toFixed(1)} (${least.toFixed(1)} to ${most.toFixed(1)}, spread ${spread.toFixed(1)})`
}
const kb = ({ bytes, files }) => `${Math.round(bytes / 1024)} KB in ${files}`

function show(level, starts) {
  const all = (what) => starts.map((start) => start[what])
  const last = starts.at(-1)
  console.log(`${level}, ${starts.length} starts, processor ${Math.round(summary(all('busy')).middle * 100)}% busy`)
  console.log(`  first panel, s     ${seconds(all('panel'))}`)
  console.log(`  board drawn, s     ${seconds(all('picture'))}`)
  console.log(`  downloaded         ${kb(last.before)} before the board is drawn, ${kb(last.after)} soon after, ${kb(last.game)} in a game`)
  for (const when of ['waiting', 'playing']) console.log(`  ${when.padEnd(18)} ${Math.round(last[when].triangles.middle).toLocaleString('en-GB')} triangles in ${last[when].calls.middle} calls for a picture, at most ${Math.round(last[when].triangles.most).toLocaleString('en-GB')} in ${last[when].calls.most}`)
}

const work = workFolder('tgw-measure-')
const served = []
try {
  for (const page of wanted.page.length ? wanted.page : [buildPage(work.path)]) served.push({ page, ...(await startServer({ page, work: work.path })), found: {} })
  const levels = wanted.levels.split(',')
  const starts = Number(wanted.starts)
  for (let turn = 1; turn <= starts; turn++) for (const level of levels) for (const each of served) {
    if (wanted.quiet) await quieter(Number(wanted.quiet) / 100)
    const found = await open(each, level, turn === starts)
    ;(each.found[level] ??= []).push(found)
    console.log(`${turn} ${level}: ${(found.picture / 1000).toFixed(1)} s, processor ${Math.round(found.busy * 100)}% busy`)
  }
  for (const { page, found } of served) {
    console.log(`\n${page}\n${found[levels[0]][0].graphics}`)
    for (const level of levels) show(level, found[level])
  }
  if (wanted.out) writeFileSync(wanted.out, JSON.stringify({ when: new Date().toISOString(), pages: served.map(({ page, found }) => ({ page, found })) }, null, 1))
  if (served.length === 2) for (const level of levels) {
    const [before, now] = served.map(({ found }) => found[level].map(({ picture }) => picture))
    if (!isSlower(before, now)) continue
    console.error(`At ${level} the board of the second build appears later than twice the spread of the first allows.`)
    process.exitCode = 1
  }
} finally {
  for (const { stop } of served) await stop()
  work.remove()
}
