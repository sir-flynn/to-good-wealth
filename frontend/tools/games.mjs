// Plays five games in a row at one table and sees that the page keeps nothing of them: npm run games
// One person against a bot, on the real server in a game that is made short, each with a rematch after it. Then the garbage is collected, and what is
// left is counted.
//   --page <folder>   a page already built
//   --games <number>  how many, 5 unless told otherwise
//   --snapshot <file>  what is in the page's memory after the second game and at the end, to compare in the Memory panel of Chromium's own tools
//   --who             says which line of the page's code each listener that has been added since the second game comes from. Build without minifying for that
import assert from 'node:assert/strict'
import { createWriteStream } from 'node:fs'
import { resolve } from 'node:path'
import { parseArgs } from 'node:util'
import { launch } from './browsers.mjs'
import { NAMES } from './names.mjs'
import { button, isTheirMove, openCorner, PRESS_PATIENCE, readAll, see, sitDown, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, sleep, startServer, until, workFolder } from './serve.mjs'

const GAME_PATIENCE = 300_000
const SETTLED = 2 // games after which everything that is made once for the page has been made
const { values: { page: built, games, who, snapshot } } = parseArgs({ options: { snapshot: { type: 'string' }, page: { type: 'string' }, games: { type: 'string', default: '5' }, who: { type: 'boolean' } } })

/** Before anything of the page runs: remembers who listens to what, and how many listen now. */
function watchListeners() {
  const { addEventListener, removeEventListener } = EventTarget.prototype
  const heard = window.heard = new Set()
  const keyOf = (type, options) => `${type} ${Boolean(options?.capture ?? options)}`
  EventTarget.prototype.addEventListener = function (type, act, options) {
    const target = this ?? window
    addEventListener.call(target, type, act, options)
    const key = keyOf(type, options)
    if (!act || [...heard].some((each) => each.key === key && each.act.deref() === act && each.target.deref() === target)) return
    const entry = { key, act: new WeakRef(act), target: new WeakRef(target), from: new Error().stack.split('\n').slice(2, 7).map((line) => line.trim()).join(' < ') }
    heard.add(entry)
    options?.signal?.addEventListener('abort', () => heard.delete(entry))
  }
  EventTarget.prototype.removeEventListener = function (type, act, options) {
    const target = this ?? window
    removeEventListener.call(target, type, act, options)
    const key = keyOf(type, options)
    for (const each of heard) if (each.key === key && each.act.deref() === act && each.target.deref() === target) heard.delete(each)
  }
  window.listening = () => {
    const from = {}
    for (const each of heard) {
      const target = each.target.deref()
      if (!target || (target instanceof Node && !target.isConnected)) continue
      const name = `${each.key} on ${target.constructor.name} from ${each.from}`
      from[name] = (from[name] ?? 0) + 1
    }
    return from
  }
}

const work = workFolder('tgw-games-')
let server
let browser
try {
  server = await startServer({ page: built ? resolve(built) : buildPage(work.path), work: work.path, tags: 'smoke' })
  browser = await launch('chromium')
  const ada = await sitDown(browser, 'Ada', { width: 900, height: 600 }, { reducedMotion: 'no-preference', settings: { muted: false } })
  const { page, problems } = ada
  const context = page.context()
  if (who) await context.addInitScript(watchListeners)
  const browserSide = await context.newCDPSession(page)
  await browserSide.send('Performance.enable')
  const weigh = async () => {
    for (let i = 0; i < 3; i++) {
      await browserSide.send('HeapProfiler.collectGarbage')
      await sleep(200)
    }
    const { metrics } = await browserSide.send('Performance.getMetrics')
    const of = (name) => metrics.find((metric) => metric.name === name).value
    return { listeners: of('JSEventListeners'), nodes: of('Nodes'), documents: of('Documents'), MB: Math.round(of('JSHeapUsedSize') / 2 ** 20 * 100) / 100, who: who ? await page.evaluate(() => window.listening()) : null }
  }
  const keepMemory = async (name) => {
    const file = createWriteStream(`${resolve(snapshot)}-${name}.heapsnapshot`)
    const write = ({ chunk }) => file.write(chunk)
    browserSide.on('HeapProfiler.addHeapSnapshotChunk', write)
    await browserSide.send('HeapProfiler.takeHeapSnapshot', { reportProgress: false })
    browserSide.off('HeapProfiler.addHeapSnapshotChunk', write)
    await new Promise((done) => file.end(done))
  }
  await page.goto(server.url)
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await button(ada, NAMES.create).click()
  await page.getByRole('radio', { name: NAMES.shortRace }).click({ force: true })
  await button(ada, NAMES.addBot).click()
  await until(() => ada.state?.players.length === 2, 'a bot')
  const left = []
  for (let game = 1; game <= Number(games); game++) {
    await button(ada, NAMES.start).click()
    await page.getByRole('region', { name: NAMES.move }).waitFor()
    await readAll(ada)
    for (const name of [NAMES.settings, NAMES.help, NAMES.passport]) {
      if (name !== NAMES.passport) await openCorner(ada, name)
      else await until(async () => { // another card may come out between two, and is read first
        await readAll(ada)
        return button(ada, name).first().click({ timeout: PRESS_PATIENCE }).then(() => true, () => false)
      }, 'the passport')
      await page.getByRole('dialog').waitFor()
      await page.keyboard.press('Escape')
      await page.getByRole('dialog').waitFor({ state: 'detached' })
    }
    await until(async () => {
      const { state } = ada
      if (state.phase === 'over') return true
      if (isTheirMove(ada)) await takeTurn(ada, state)
    }, 'the end of the game', GAME_PATIENCE)
    await see(ada, 'The last day')
    await button(ada, NAMES.skipToResults).click()
    await page.getByRole('list', { name: NAMES.podium }).waitFor()
    await button(ada, NAMES.playAgainAnyhow).click()
    await button(ada, NAMES.start).waitFor()
    await sleep(3000)
    left.push(await weigh())
    const { who: _, ...counts } = left.at(-1)
    console.log(`After game ${game}:`, counts)
    if (snapshot && (game === SETTLED || game === Number(games))) await keepMemory(game)
  }
  if (who) {
    const [before, now] = [left[SETTLED - 1].who, left.at(-1).who]
    for (const [from, count] of Object.entries(now)) if (count > (before[from] ?? 0)) console.log(`+${count - (before[from] ?? 0)}: ${from}`)
  }
  const [settled, end] = [left[SETTLED - 1], left.at(-1)]
  const more = end.listeners - settled.listeners
  // one comes and goes, as something may just be under way, but whatever is kept of a game is kept of each
  assert(more <= 0 || more < Number(games) - SETTLED, `${more} listeners more than after game ${SETTLED}`)
  assert.deepEqual(problems, [], 'The console')
} catch (error) {
  await tellWhatWasSeen('games')
  throw error
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
