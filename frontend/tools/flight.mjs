// Flies from a real game to the first place there is and home again, in a real browser: npm run world:flight
//   --page <folder>   a built page. Without it the page is built first, with the maps in .world
//   --maps <folder>   other maps to build it with, such as world/test, which are in git and lead to an invented island
//   --software        draws without a graphics card, as in CI, in a small window
//   --level high      how finely to draw: low, medium, high or ultra
//   --trips 10        how often to go there and back; what the page keeps on the graphics card may not grow
//   --times           says how long the pictures took. The numbers mean something only when nothing else is running
//   --loss            takes the graphics card away in each part of the way, which has to end at a board that can be played
//   --scenes          instead of trips: skips the way, is called home, changes the level, asks for less movement, and uses a phone
// It fails on anything in the console, anything the security policy stops, and anything asked of another host. MEASURE_ANGLE is as for measure.mjs.
import assert from 'node:assert/strict'
import { platform } from 'node:os'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { checkQuiet, playOn, SCENES } from './flight/scenes.mjs'
import { arrived, button, home, setOff, sitDown } from './flight/table.mjs'
import { summary } from './measure/spread.mjs'
import { buildPage, sleep, startServer, workFolder } from './serve.mjs'

/** Shares of the way there at which the card is taken away: over the board, at each join, over the country, and at the place. */
const LOST_AT = [0.1, 0.3, 0.38, 0.6, 0.74, 1]
const WAY_MS = 8000
const { values: { page: built, maps, software, level, trips, times, loss, scenes } } = parseArgs({
  options: {
    page: { type: 'string' }, maps: { type: 'string' }, software: { type: 'boolean' }, level: { type: 'string', default: 'high' },
    trips: { type: 'string', default: '10' }, times: { type: 'boolean' }, loss: { type: 'boolean' }, scenes: { type: 'boolean' },
  },
})
const usual = software ? 'swiftshader' : platform() === 'win32' ? 'd3d11' : platform() === 'darwin' ? 'metal' : 'gl-egl'
const { MEASURE_ANGLE: angle = usual } = process.env
const how = { level, size: software ? { width: 800, height: 500 } : { width: 1440, height: 900 } }

const pictures = ({ tab }) => tab.evaluate(() => window.pictures.splice(0))
function tell(what, gaps) {
  const inOrder = gaps.toSorted((a, b) => a - b)
  console.log(`  ${what}: ${gaps.length} pictures, ${summary(gaps).middle.toFixed(1)} ms in the middle, ${inOrder[Math.floor(gaps.length * 0.95)].toFixed(1)} ms at the slowest twentieth, ${Math.round(inOrder.at(-1))} ms at worst`)
}

async function thereAndBack(person) {
  await setOff(person)
  await pictures(person)
  await arrived(person)
  const out = await pictures(person)
  await sleep(1500)
  await button(person, 'Back to the board').click()
  await pictures(person)
  await home(person)
  return { out, home: await pictures(person) }
}

async function flyOften(browser, url) {
  const ada = await sitDown(browser, url, how)
  let first = null
  for (let trip = 1; trip <= Number(trips); trip++) {
    const took = await thereAndBack(ada)
    const kept = await ada.tab.evaluate(() => ({ ...window.kept }))
    console.log(`${level}, trip ${trip}: on the card ${Object.entries(kept).map(([what, many]) => `${many} ${what}`).join(', ')}`)
    if (times) {
      tell('out', took.out)
      tell('home', took.home)
    }
    if (trip === 2) first = kept // by then everything has been drawn once in each direction
    else if (first) assert.deepEqual(kept, first, 'Something is left on the graphics card after each trip')
  }
  await checkQuiet([ada], url, 'there and back')
}

/** Somebody whose graphics card fails is at the board again, and plays on. */
async function loseAt(browser, url, share) {
  const ada = await sitDown(browser, url, how)
  await setOff(ada)
  await sleep(share === 1 ? WAY_MS + 1000 : WAY_MS * (0.065 + 0.85 * share))
  await ada.tab.evaluate(() => document.querySelector('[role=img] canvas, canvas[role=img]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await home(ada)
  await playOn(ada)
  await checkQuiet([ada], url, `the card was lost at ${share}`)
  await ada.context.close()
  console.log(`  lost at ${share}: back at the board, and playing`)
}

async function playScenes(browser, url) {
  for (const [name, scene] of Object.entries(SCENES)) {
    const from = Date.now()
    const people = await scene(browser, url, how)
    await checkQuiet(people, url, name)
    for (const { context } of people) await context.close()
    console.log(`  ${name}: as it should be, in ${Math.round((Date.now() - from) / 1000)} s`)
  }
}

const work = workFolder('tgw-flight-')
let server
let browser
try {
  server = await startServer({ page: built ? resolve(built) : buildPage(work.path, maps && resolve(maps)), work: work.path })
  browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--ignore-gpu-blocklist', software ? '--enable-unsafe-swiftshader' : '--enable-gpu'] })
  if (loss) for (const share of LOST_AT) await loseAt(browser, server.url, share)
  if (scenes) await playScenes(browser, server.url)
  if (!loss && !scenes) await flyOften(browser, server.url)
  console.log('The way there and back is as it should be.')
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
