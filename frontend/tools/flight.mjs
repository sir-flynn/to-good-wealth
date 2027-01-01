// Flies from a real game to the first place there is, or another, and home again, in a real browser: npm run world:flight
//   --page <folder>   a built page. Without it the page is built first, with the maps in .world
//   --maps <folder>   other maps to build it with, such as world/test, which are in git and lead to an invented island
//   --software        draws without a graphics card, as in CI, in a small window
//   --level high      how finely to draw: low, medium, high or ultra
//   --place "Aqualot"  which place, by the name the list gives it, and with semicolons several, one after another
//   --stills <folder> saves what is seen on the way out, there and on the way home
//   --trips 10        how often to go there and back; what the page keeps on the graphics card may not grow. With several places, each is
//                     held to its own, which takes two rounds of them and a trip more
//   --times           says how long the pictures took. The numbers mean something only when nothing else is running
//   --loss            takes the graphics card away in each part of the way to every place named, which has to end at a board that can be played
//   --scenes          instead of trips: skips the way, is called home, changes the level, asks for less movement, and uses a phone
// It fails on anything in the console, anything the security policy stops, and anything asked of another host. MEASURE_ANGLE is as for measure.mjs.
import assert from 'node:assert/strict'
import { mkdirSync, writeFileSync } from 'node:fs'
import { platform } from 'node:os'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { checkQuiet, playOn, SCENES } from './flight/scenes.mjs'
import { arrived, button, home, setOff, sitDown } from './flight/table.mjs'
import { watchKept } from './measure/kept.mjs'
import { summary } from './measure/spread.mjs'
import { NAMES } from './names.mjs'
import { buildPage, sleep, startServer, workFolder } from './serve.mjs'

/** Shares of the way there at which the card is taken away: over the board, at each join, over the country, and at the place. */
const LOST_AT = [0.1, 0.3, 0.38, 0.6, 0.74, 1]
const WAY_MS = 8000
const { values: { page: built, maps, software, level, trips, times, loss, scenes, place, stills } } = parseArgs({
  options: {
    page: { type: 'string' }, maps: { type: 'string' }, software: { type: 'boolean' }, level: { type: 'string', default: 'high' },
    trips: { type: 'string', default: '10' }, times: { type: 'boolean' }, loss: { type: 'boolean' }, scenes: { type: 'boolean' },
    place: { type: 'string', default: '' }, stills: { type: 'string' },
  },
})
/** An empty name is the first on the list. */
const places = place.split(';')
const left = watchKept(places)
if (!loss && !scenes && !stills && !times) assert(Number(trips) >= left.least, `With fewer than ${left.least} trips nothing is compared`)
if (stills) mkdirSync(resolve(stills), { recursive: true })
const usual = software ? 'swiftshader' : platform() === 'win32' ? 'd3d11' : platform() === 'darwin' ? 'metal' : 'gl-egl'
const { MEASURE_ANGLE: angle = usual } = process.env
const how = { level, size: software ? { width: 800, height: 500 } : { width: 1440, height: 900 } }

const pictures = ({ tab }) => tab.evaluate(() => window.pictures.splice(0))
function tell(what, gaps) {
  const inOrder = gaps.toSorted((a, b) => a - b)
  console.log(`  ${what}: ${gaps.length} pictures, ${summary(gaps).middle.toFixed(1)} ms in the middle, ${inOrder[Math.floor(gaps.length * 0.95)].toFixed(1)} ms at the slowest twentieth, ${Math.round(inOrder.at(-1))} ms at worst`)
}

/** Takes pictures until it is told to stop. */
function film({ tab }, name) {
  if (!stills) return async () => {}
  let on = true
  const done = (async () => {
    for (let i = 0; on; i++) {
      writeFileSync(join(resolve(stills), `${name}-${String(i).padStart(2, '0')}.jpg`), await tab.screenshot({ type: 'jpeg', quality: 85 }))
      await sleep(450)
    }
  })()
  return async () => { on = false; await done }
}

async function thereAndBack(person, to) {
  const from = Date.now()
  await setOff(person, to)
  console.log(`  ${to || 'the first place'}: under way ${Date.now() - from} ms after it was chosen`)
  await pictures(person)
  const name = `${level}-${to.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'first'}`
  const enough = film(person, `${name}-out`)
  await arrived(person)
  await enough()
  const out = await pictures(person)
  await sleep(1500)
  if (stills) writeFileSync(join(resolve(stills), `${name}-there.jpg`), await person.tab.screenshot({ type: 'jpeg', quality: 90 }))
  await button(person, NAMES.backToBoard).click()
  await pictures(person)
  await home(person)
  return { out, home: await pictures(person) }
}

async function flyOften(browser, url) {
  const ada = await sitDown(browser, url, how)
  for (let trip = 1; trip <= Number(trips); trip++) {
    const took = await thereAndBack(ada, places[(trip - 1) % places.length])
    const kept = await ada.tab.evaluate(() => ({ ...window.kept }))
    console.log(`${level}, trip ${trip}: on the card ${Object.entries(kept).map(([what, many]) => `${many} ${what}`).join(', ')}`)
    if (times) {
      tell('out', took.out)
      tell('home', took.home)
    }
    assert.equal(left.after(kept), '', 'Something is left on the graphics card after each trip')
  }
  await checkQuiet([ada], url, 'there and back')
}

/** Somebody whose graphics card fails is at the board again, and plays on. */
async function loseAt(browser, url, to, share) {
  const ada = await sitDown(browser, url, how)
  await setOff(ada, to)
  await sleep(share === 1 ? WAY_MS + 1000 : WAY_MS * (0.065 + 0.85 * share))
  await ada.tab.evaluate(() => document.querySelector('[role=img] canvas, canvas[role=img]').getContext('webgl2').getExtension('WEBGL_lose_context').loseContext())
  await home(ada)
  await playOn(ada)
  await checkQuiet([ada], url, `the card was lost at ${share}`)
  await ada.context.close()
  console.log(`  ${to || 'the first place'}, lost at ${share}: back at the board, and playing`)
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
  if (loss) for (const to of places) for (const share of LOST_AT) await loseAt(browser, server.url, to, share)
  if (scenes) await playScenes(browser, server.url)
  if (!loss && !scenes) await flyOften(browser, server.url)
  console.log('The way there and back is as it should be.')
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
