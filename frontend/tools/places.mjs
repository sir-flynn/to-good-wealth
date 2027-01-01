// Shows a place that has been built, by itself, and tries it in a real browser, from the game's own server and under its security policy.
//   npm run world:places                       opens a page to look at, until it is stopped with Ctrl+C
//   npm run world:places -- --check            measures it at every level, and compares its light with what was approved
//   npm run world:places -- --speed            times the pictures of three arrivals at every level
//   npm run world:places -- --pictures <dir>   saves what it looks like along the last of the journey
//   npm run world:places -- --views <dir>      saves and measures every place, or those named with --places a,b, from its own views by day and at dusk
//   npm run world:places -- --draw             draws every place whose maps are there, or a few on the invented land with --maps world/test
// It needs the real maps, in .world unless told otherwise with --maps. A machine with a graphics card says which to use, as for smoke.mjs:
// SMOKE_ANGLE=d3d11 on Windows. Only then do its times mean anything.
import assert from 'node:assert/strict'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { build } from 'vite'
import { frontend, startServer, workFolder } from './serve.mjs'
import { world } from './world/plugin.mjs'

const { values: { maps, check, draw, speed, pictures, views, places, from, levels } } = parseArgs({
  options: { maps: { type: 'string', default: join(frontend, '.world') }, check: { type: 'boolean' }, draw: { type: 'boolean' }, speed: { type: 'boolean' }, pictures: { type: 'string' }, views: { type: 'string' }, places: { type: 'string', default: '' }, from: { type: 'string', default: 'door,above' }, levels: { type: 'string', default: 'low,phone,medium,high,ultra' } },
})
const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
const PATIENCE = 300_000
/** Shares of the journey that are looked at, as the approved pictures are named. */
const LOOKED_AT = [0.8, 0.86, 0.9, 1]
/** What was approved: mean light round the building in the mock-up, with the light that catches the camera and without it. */
const APPROVED = JSON.parse(readFileSync(join(frontend, 'tools/places/approved.json'), 'utf8'))
const ALIKE = 0.1
/** Towns, a sea, a front cut from the rock, a private home, a winter and a farm: between them they are made of the finishes below. */
const SAMPLE = ['young-founders', 'island-escape', 'seven-wonders', 'vegas-modest', 'alpine-winter', 'founders-abroad', 'fairway-tour', 'city-farm']
const OF = ['earth', 'facade', 'lampGlow', 'leaves', 'pool', 'rock', 'slate', 'snow', 'stone', 'water', 'window']
/** Triangles at each level, for places drawn from their packs. The hotel built by hand is held to what was approved in detail.test.ts. plain.test.ts holds the whole of a model to the same. */
const MOST = { low: 120_000, phone: 200_000, medium: 500_000, high: 824_000, ultra: 824_000 }
/** A picture of one colour strays 0 from its middle, and the plainest place more than this. */
const PLAIN = 4
/** The moment the approved pictures were taken at, for the flag and the water. */
const CLOCK = 9.5654
const MB = 1e6

/** The longest few, each with its place in the order they were done in. */
const longest = (pieces) => pieces.map((ms, i) => ({ ms, i })).sort((a, b) => b.ms - a.ms).slice(0, 8).map(({ ms, i }) => `${ms} ms (${i} of ${pieces.length})`).join(', ')

async function time(tab) {
  for (const level of levels.split(',')) {
    await tab.evaluate((level) => { window.places.size(979, 612); return window.places.open(level) }, level)
    for (let flight = 0; flight < 3; flight++) {
      const gaps = (await tab.evaluate(() => { window.places.hold(null); return window.places.fly() })).sort((a, b) => a - b)
      const at = (share) => Math.round(gaps[Math.floor((gaps.length - 1) * share)])
      console.log(`${level}, arrival ${flight + 1}: ${gaps.length} pictures, ${at(0.5)} ms in the middle, ${at(0.95)} ms at the slowest twentieth, ${at(1)} ms at worst`)
    }
  }
}

async function tryOut(tab) {
  const told = []
  for (const level of levels.split(',')) {
    await visit(tab) // afresh, so that no level is slowed by what the last one left to be cleared away
    const opened = await tab.evaluate((level) => window.places.open(level), level)
    assert(opened, 'There are no maps of a place that has been built: npm run world fetches them')
    const { most, light } = await tab.evaluate(({ approved, clock }) => {
      const { places } = window
      places.size(1440, 900)
      places.hold(clock)
      const at = (moving) => Math.max(...places.JOURNEY.map((pose) => places.settled(pose, { moving }).triangles))
      const most = { moving: at(true), resting: at(false) }
      const light = approved.map(({ share, lit, unlit }) => ({ share, approved: [lit, unlit], now: [true, false].map((halo) => +places.brightness(places.poseAt(share), { halo }).toFixed(1)) }))
      return { most, light }
    }, { approved: APPROVED, clock: CLOCK })
    const { shapes, pictures: painted, drawn: aside, shadows } = opened.bytes
    console.log(`${level}: ready in ${opened.ms} ms, tasks over 50 ms [${opened.longTasks}], longest pieces of work ${longest(opened.pieces)}, ${opened.triangles.whole} triangles in all, at most ${most.moving} moving and ${most.resting} resting, ` +
      `${(shapes / MB).toFixed(1)} MB of shapes, ${(painted / MB).toFixed(1)} MB of pictures, ${(aside / MB).toFixed(1)} MB of mirrors and corners, ${(shadows / MB).toFixed(1)} MB of shadows`)
    console.log(`  light: ${light.map(({ share, approved, now }) => `${share} ${now.join('/')} (approved ${approved.join('/')})`).join(', ')}`)
    told.push({ level, ...opened, most, light })
    assert.equal(await tab.evaluate(() => window.places.error()), 0, 'The graphics card complained')
    assert.deepEqual(await tab.evaluate(() => window.places.broken), [], 'The security policy was broken')
  }
  const left = await tab.evaluate(() => window.places.close())
  const again = await tab.evaluate(async (level) => { await window.places.open(level); return window.places.close() }, told.at(-1).level)
  assert.deepEqual(again, left, 'A second visit left more on the card than the first') // three.js keeps a few small things of its own
  for (const { level, light } of told) for (const { share, approved, now } of light) {
    now.forEach((value, i) => assert(Math.abs(value / approved[i] - 1) < ALIKE, `At ${level} the light round the building at ${share} is ${value}, and not ${approved[i]}`))
  }
  console.log(`Left on the card: ${JSON.stringify(left)}`)
}

/** Set once the server has an address. */
let address = ''
async function visit(tab) {
  await tab.goto(`${address}?quiet`)
  await tab.waitForFunction(() => window.places)
}

async function photograph(tab, folder) {
  mkdirSync(folder, { recursive: true })
  for (const level of levels.split(',')) {
    await tab.evaluate((level) => window.places.open(level), level)
    for (const [size, width, height, moving] of [['resting', 1440, 900, false], ['moving', 979, 612, true]]) for (const share of LOOKED_AT) for (const halo of [true, false]) {
      const picture = await tab.evaluate(([width, height, moving, share, halo, clock]) => {
        const { places } = window
        places.size(width, height)
        places.hold(clock)
        places.settled(places.poseAt(share), { moving, halo })
        return document.querySelector('canvas').toDataURL()
      }, [width, height, moving, share, halo, CLOCK])
      writeFileSync(join(folder, `${level}-${size}-${share.toFixed(2)}${halo ? '' : '-no-halo'}.png`), Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'))
    }
  }
}

async function survey(tab, folder) {
  mkdirSync(folder, { recursive: true })
  const ids = places ? places.split(',') : await tab.evaluate(() => window.places.ids())
  for (const level of levels.split(',')) for (const id of ids) {
    const told = await tab.evaluate(([level, id]) => window.places.open(level, 'dusk', id), [level, id])
    assert(told, `There are no maps of "${id}"`)
    const most = { moving: 0, resting: 0 }
    for (const mood of ['dusk', 'day']) for (const name of from.split(',')) {
      const { picture, moving, resting } = await tab.evaluate(([name, mood, clock]) => {
        const { places } = window
        places.light(mood)
        places.size(1440, 900)
        places.hold(clock)
        const moving = places.view(name, { moving: true }).triangles
        const resting = places.view(name).triangles
        return { picture: document.querySelector('canvas').toDataURL('image/jpeg', 0.9), moving, resting }
      }, [name, mood, CLOCK])
      most.moving = Math.max(most.moving, moving)
      most.resting = Math.max(most.resting, resting)
      writeFileSync(join(folder, `${id}-${level}-${mood}-${name}.jpg`), Buffer.from(picture.slice(picture.indexOf(',') + 1), 'base64'))
    }
    const { shapes, pictures: painted, drawn: aside, shadows } = told.bytes
    console.log(`${id} at ${level}: ready in ${told.ms} ms, tasks over 50 ms [${told.longTasks}], longest pieces of work ${longest(told.pieces)}, at most ${most.moving} triangles moving and ${most.resting} resting, ` +
      `${(shapes / MB).toFixed(1)} MB of shapes, ${(painted / MB).toFixed(1)} MB of pictures, ${(aside / MB).toFixed(1)} MB of mirrors and corners, ${(shadows / MB).toFixed(1)} MB of shadows`)
    assert.equal(await tab.evaluate(() => window.places.error()), 0, 'The graphics card complained')
  }
}

/** Builds and draws each place, by day and at dusk, and fails if the card refuses anything. */
async function drawAll(tab) {
  const invented = await tab.evaluate(() => window.places.invented())
  const ids = places ? places.split(',') : invented ? SAMPLE : await tab.evaluate(() => window.places.ids())
  assert(ids.length, 'There are no maps of a place that has been built: npm run world fetches them')
  const seen = new Set()
  for (const level of levels.split(',')) for (const id of ids) {
    const told = await tab.evaluate(([level, id]) => window.places.open(level, 'dusk', id), [level, id])
    assert(told, `There are no maps of "${id}"`)
    const drawn = await tab.evaluate(([views, clock]) => {
      const { places } = window
      places.size(480, 300)
      places.hold(clock)
      return ['dusk', 'day'].flatMap((mood) => {
        places.light(mood)
        return views.map((view) => ({ mood, view, triangles: places.view(view).triangles, variety: places.variety() }))
      })
    }, [from.split(','), CLOCK])
    const most = await tab.evaluate((id) => window.places.fromPack(id), id) ? MOST[level] : Infinity
    assert(told.triangles.whole <= most, `"${id}" has ${told.triangles.whole} triangles at ${level}`) // High and Ultra draw some of them more than once
    for (const { mood, view, variety } of drawn) {
      assert(variety > PLAIN, `Nothing to speak of is to be seen of "${id}" from the ${view} at ${level}, ${mood}: ${variety.toFixed(1)}`)
    }
    for (const finish of await tab.evaluate(() => window.places.finishes())) seen.add(finish)
    assert.equal(await tab.evaluate(() => window.places.error()), 0, `The graphics card complained of "${id}" at ${level}`)
    console.log(`${id} at ${level}: ${told.triangles.whole} triangles in all, at most ${Math.max(...drawn.map(({ triangles }) => triangles))} in a picture, ${(told.bytes.shapes / MB).toFixed(1)} MB of shapes, ${(told.bytes.pictures / MB).toFixed(1)} MB of pictures`)
  }
  if (!places) assert.deepEqual(OF.filter((finish) => !seen.has(finish)), [], 'These were never drawn')
}

const work = workFolder('tgw-places-')
let server
let browser
try {
  const page = join(work.path, 'dist')
  await build({
    root: join(frontend, 'tools/places'), configFile: false, logLevel: 'warn', plugins: [world({ folder: resolve(maps) })],
    worker: { format: 'es' }, build: { outDir: page, emptyOutDir: true, chunkSizeWarningLimit: 2000, assetsInlineLimit: 0 },
  })
  server = await startServer({ page, work: work.path })
  if (check || draw || pictures || speed || views) {
    browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
    const tab = await browser.newPage()
    tab.setDefaultTimeout(PATIENCE)
    const problems = []
    const others = []
    tab.on('pageerror', (error) => problems.push(error.message))
    tab.on('console', (message) => { if (message.type() === 'error') problems.push(message.text().slice(0, 500)) })
    tab.on('request', (request) => { if (!request.url().startsWith(server.url) && !request.url().startsWith('data:')) others.push(request.url()) })
    address = server.url
    await visit(tab)
    if (pictures) await photograph(tab, resolve(pictures))
    if (draw) await drawAll(tab)
    if (views) await survey(tab, resolve(views))
    if (speed) await time(tab)
    if (check) await tryOut(tab)
    assert.deepEqual(await tab.evaluate(() => window.places.broken), [], 'The security policy was broken')
    assert.deepEqual(problems, [], 'The console')
    assert.deepEqual(others, [], 'Something was asked of another host')
    console.log('The place is as it should be.')
  } else {
    console.log(`Look at it on ${server.url}. Ctrl+C stops it.`)
    await new Promise((end) => process.once('SIGINT', end))
  }
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
