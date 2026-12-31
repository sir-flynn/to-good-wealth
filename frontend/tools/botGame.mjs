// Plays one person against a bot, from the first page to the podium, on a laptop and on a phone held both ways: npm run smoke:bots
// SMOKE_BROWSER picks the browser, SMOKE_SCREENS some of the screens, SMOKE_PICTURES a folder for pictures of what was seen, and SMOKE_FULL=1
// plays every round of a short game, in place of one that starts at the way out of The Grind. SMOKE_STARTS=200 plays no game, and only sees the
// sound start that many times on each screen, SMOKE_ABREAST of them side by side.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { createServer } from 'node:net'
import * as playwright from 'playwright'
import { chosenBrowser, launch } from './browsers.mjs'
import { lifeline } from './lifeline.mjs'
import { button, isTheirMove, PATIENCE, PRESS_PATIENCE, see, sitDown, takePicture, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, startServer, until, workFolder } from './serve.mjs'

const FULL = process.env.SMOKE_FULL === '1'
const STARTS = Number(process.env.SMOKE_STARTS ?? (process.env.CI ? 60 : 0)) // for one trial
const ABREAST = Number(process.env.SMOKE_ABREAST ?? 4)
const GAME_PATIENCE = (FULL ? 45 : 5) * 60_000
const SCREENS = {
  laptop: { width: 1366, height: 768, keyboard: true },
  upright: { width: 390, height: 844, moves: true },
  sideways: { width: 844, height: 390 },
}
const SHEETS = [['Money', /Money and loans|^£/], ['Shares', /Stock market/], ['Passport', /^Passport/], ['Settings', 'Settings'], ['Help', 'How to play']]
const GAMES_A_SERVER = 5 // that one address may have open
const FEWEST_COLOURS = 60 // of the 32,768 that are told apart
const OFFLINE = /WebSocket|wss?:\/\/|^Failed to load resource/ // what browsers say of a line that has gone
const engine = process.env.CI ? 'webkit' : chosenBrowser()

/** Notes every sound desk that the page makes, and in `soundStory` whatever was asked of it, on which event, and what came of it. */
function watchSound() {
  const story = []
  const tell = (words) => story.push(`${Math.round(performance.now())}ms ${words}`)
  const now = () => {
    const { isActive, hasBeenActive } = navigator.userActivation ?? {}
    return `on ${window.event?.type ?? 'no event'}, page ${document.visibilityState}, ${isActive ? 'just pressed' : hasBeenActive ? 'pressed before' : 'never pressed'}`
  }
  window.desks = []
  window.soundStory = () => [...story, `${Math.round(performance.now())}ms looked at: ${window.desks.map(({ state, currentTime }) => `${state} at ${currentTime}s`).join() || 'no desk'}, ${now()}`]
  window.AudioContext = class extends window.AudioContext {
    constructor(...options) {
      super(...options)
      window.desks.push(this)
      tell(`built, ${this.state}, ${now()}`)
      this.addEventListener('statechange', () => tell(`became ${this.state}`))
      this.addEventListener('error', () => tell('had an error'))
    }

    resume() {
      return this.follow('resume', super.resume())
    }

    suspend() {
      return this.follow('suspend', super.suspend())
    }

    follow(what, answer) {
      const name = `${what} ${story.length}`
      tell(`${name} asked while ${this.state}, ${now()}`)
      answer.then(() => tell(`${name} done`), (error) => tell(`${name} refused: ${error}`))
      return answer
    }
  }
  document.addEventListener('visibilitychange', () => tell(`page ${document.visibilityState}`))
}

const hearing = (page) => page.evaluate(() => window.desks.map(({ state }) => state))

/** Waits for the sound, and if it does not come, says what became of it. */
async function hearItStart(page) {
  await until(async () => (await hearing(page))[0] === 'running', 'the sound to start').catch(async (error) => {
    throw new Error(`${error.message}:\n${(await page.evaluate(() => window.soundStory())).join('\n')}`)
  })
}

/** Nothing may stick out sideways, and the board may not have been given up. */
async function checkPage({ page }, where) {
  const { across, width, canvas, told } = await page.evaluate(() => ({
    across: document.documentElement.scrollWidth,
    width: innerWidth,
    canvas: Boolean(document.querySelector('canvas')),
    told: document.body.innerText.includes("can't draw the 3D board"),
  }))
  assert(across <= width, `${where} is ${across}px across on a screen of ${width}px`)
  assert(canvas && !told, `${where} has no board`)
}

/** How many colours the canvas shows with everything else hidden. A blank one has hardly any. */
async function coloursDrawn({ page }) {
  const showOnlyCanvas = (only) => page.evaluate((hide) => {
    document.documentElement.style.visibility = hide ? 'hidden' : ''
    document.querySelector('canvas').style.visibility = hide ? 'visible' : ''
  }, only)
  await showOnlyCanvas(true)
  const picture = await page.screenshot().finally(() => showOnlyCanvas(false))
  return page.evaluate(async (bytes) => {
    const image = await createImageBitmap(new Blob([new Uint8Array(bytes)], { type: 'image/png' }))
    const paper = new OffscreenCanvas(image.width, image.height).getContext('2d')
    paper.drawImage(image, 0, 0)
    const { data } = paper.getImageData(0, 0, image.width, image.height)
    const colours = new Set()
    for (let i = 0; i < data.length; i += 4) colours.add((data[i] >> 3 << 10) | (data[i + 1] >> 3 << 5) | (data[i + 2] >> 3))
    return colours.size
  }, [...picture])
}

async function checkDrawn(person, where) {
  let colours
  await until(async () => (colours = await coloursDrawn(person)) >= FEWEST_COLOURS, `${where} to be drawn`, PATIENCE)
    .catch((error) => { throw new Error(`${error.message}: ${colours} colours`) })
  console.log(`${where} is drawn in ${colours} colours`)
}

/** Every sheet fits the screen, holds the focus, and gives it back when Escape closes it. */
async function checkSheets(person, picture) {
  const { page } = person
  const { width, height } = page.viewportSize()
  for (const [what, name] of SHEETS) {
    const opener = button(person, name).first()
    await opener.focus() // which waits for it, and fails without it
    await page.keyboard.press('Enter')
    const sheet = page.getByRole('dialog')
    await sheet.waitFor()
    await picture(`sheet ${what}`)
    const box = await sheet.boundingBox()
    assert(box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1, `${what} does not fit: ${JSON.stringify(box)}`)
    assert(await page.evaluate(() => Boolean(document.activeElement?.closest('dialog'))), `${what} opened without the focus`)
    for (let i = 0; i < 4; i++) await page.keyboard.press('Tab')
    assert(await page.evaluate(() => document.activeElement === document.body || Boolean(document.activeElement?.closest('dialog'))), `Tab left ${what} for the page behind it`)
    await page.keyboard.press('Escape')
    await sheet.waitFor({ state: 'detached' })
    assert(await opener.evaluate((element) => element === document.activeElement), `${what} did not give the focus back`)
  }
}

/** A line that drops for a while is told of, and the game goes on from where it was. */
async function checkDrop(person, line) {
  const { problems } = person
  assert.deepEqual(problems, [], 'the console before the line was cut')
  line.cut()
  await see(person, /^Connection lost/)
  line.mend()
  await person.page.getByText(/^Connection lost/).waitFor({ state: 'detached' })
  assert.deepEqual(problems.splice(0).filter((words) => !OFFLINE.test(words)), [], 'the console while the line was cut')
}

/** A page that is loaded again finds its seat in what the browser has kept. */
async function checkReload(person) {
  const { id } = person
  person.state = null
  await person.page.reload()
  await until(() => person.state, 'the game after a reload')
  assert.equal(person.id, id, 'The reload took another seat')
  await person.page.getByRole('region', { name: /move$/ }).waitFor()
}

/** Finds a button with Tab alone and presses it, as somebody without a mouse has to. */
async function pressByKeyboard({ page }, name) {
  const target = page.getByRole('button', { name }).first()
  await target.waitFor()
  for (let i = 0; i < 80; i++) {
    if (await target.evaluate((element) => element === document.activeElement)) return page.keyboard.press('Enter')
    await page.keyboard.press('Tab')
  }
  throw new Error(`Tab never reached “${name}”`)
}

/** The dice wait for an answer to a case, which is on a sheet of its own. */
async function answerCase({ page }) {
  if (!(await page.getByText('Before you roll, you have a case to answer:').count())) return
  await page.getByRole('region', { name: 'Your move' }).getByRole('listitem').getByRole('button').first().click({ timeout: PRESS_PATIENCE }).catch(() => {})
  await page.getByRole('dialog').getByRole('button').and(page.locator(':not([aria-disabled])')).last().click({ timeout: PRESS_PATIENCE }).catch(() => {})
}

/** Somebody at one of the screens, whose sound is noted. */
async function sitAt(browser, screen) {
  const { width, height, keyboard, moves } = SCREENS[screen]
  const phone = !keyboard
  const ada = await sitDown(browser, 'Ada', { width, height }, {
    settings: { muted: false },
    hasTouch: phone,
    reducedMotion: moves ? 'no-preference' : 'reduce',
    ...(phone && engine !== 'firefox' && { isMobile: true, deviceScaleFactor: 2 }), // Playwright has no phones in Firefox
  })
  await ada.page.addInitScript(watchSound)
  return ada
}

const pressOn = (screen, person, name) => (SCREENS[screen].keyboard ? pressByKeyboard(person, name) : button(person, name).first().tap())

/** From the first page to the lobby with one press, which must be enough for the sound. */
async function begin(ada, url, screen, picture) {
  const { page } = ada
  await page.goto(url)
  await page.getByLabel('Your name').waitFor()
  await page.locator('canvas').waitFor()
  await picture('welcome')
  await checkPage(ada, 'The first page')
  assert.deepEqual(await hearing(page), [], 'Sound was begun before anybody pressed anything')
  await page.getByLabel('Your name').fill('Ada')
  await pressOn(screen, ada, 'Create a game')
  await until(() => ada.state?.phase === 'lobby', 'the lobby')
  await hearItStart(page)
}

/** Begins again and again, several side by side, as what goes wrong once in twenty is not seen in one game. */
async function beginOften(browser, openServer, screen) {
  let begun = 0
  let started = 0
  const beginOnce = async (which, server) => {
    const ada = await sitAt(browser, screen)
    try {
      await begin(ada, server.url, screen, (what) => takePicture(ada, `${engine} ${screen} ${what}`))
      started++
    } catch (error) {
      console.error(`${engine}, ${screen}, start ${which}: ${error.message}`)
    } finally {
      await ada.page.context().close()
    }
  }
  const keepBeginning = async () => {
    while (begun < STARTS) {
      const server = await openServer()
      try {
        for (let i = 0; i < GAMES_A_SERVER && begun < STARTS; i++) await beginOnce(++begun, server)
      } finally {
        await server.stop()
      }
    }
  }
  await Promise.all(Array.from({ length: ABREAST }, keepBeginning))
  console.log(`${engine}, ${screen}: the sound started ${started} times in ${begun}, ${ABREAST} abreast`)
  assert.equal(started, begun, 'starts with sound')
}

async function play(browser, server, screen) {
  const { width, height } = SCREENS[screen]
  const line = await lifeline(server)
  const ada = await sitAt(browser, screen)
  const { page, problems } = ada
  page.on('requestfailed', (request) => { if (!breaking) problems.push(`${request.url()} ${request.failure()?.errorText}`) })
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.url()} ${response.status()}`) })
  let breaking = false // the line or the page is being broken on purpose, which every browser grumbles about
  let taken = 0
  const picture = (what) => takePicture(ada, `${engine} ${screen} ${String(++taken).padStart(2, '0')} ${what}`)
  const press = (name) => pressOn(screen, ada, name)
  try {
    await begin(ada, line.url, screen, picture)
    await page.getByText('Unpacking the pieces').waitFor({ state: 'detached' })
    await picture('lobby')
    await checkPage(ada, 'The lobby')
    await checkDrawn(ada, 'The lobby')

    await page.getByRole('radio', { name: /^Short/ }).click({ force: true }) // the server's answer is what marks it
    await until(() => ada.state.race.length === 'short', 'a short race')
    await press('Add a bot')
    await until(() => ada.state.players.length === 2, 'a bot')
    await press('Start the game')
    await until(() => ada.state.phase !== 'lobby', 'the game to start')
    await page.getByRole('region', { name: /move$/ }).waitFor()
    await picture('opening')
    await checkPage(ada, 'The game')
    await checkDrawn(ada, 'The game')
    await checkSheets(ada, picture)
    breaking = true
    await checkDrop(ada, line)
    await checkReload(ada) // which gives up whatever the page was fetching
    breaking = false
    await checkDrawn(ada, 'The game after a reload')
    await button(ada, 'Carry on').first().click()

    const kinds = new Set()
    await until(async () => {
      const { state } = ada
      if (state.phase === 'over') return true
      const kind = state.card?.kind
      const answers = page.getByRole('region', { name: 'Your move' }).getByRole('button')
      if (kind && !kinds.has(kind) && isTheirMove(ada) && await answers.count()) { // the card comes out once the piece has arrived
        kinds.add(kind)
        await picture(`card ${kind}`)
        await checkPage(ada, `The card ${kind}`)
      }
      await answerCase(ada)
      await takeTurn(ada, state)
    }, 'the end of the game', GAME_PATIENCE)
    await see(ada, 'The last day')
    await picture('last day')
    await press('Skip to the results')
    await page.getByRole('list', { name: 'The podium' }).waitFor()
    await picture('podium')
    await checkPage(ada, 'The podium')
    await page.getByRole('heading', { name: 'How well you chose' }).scrollIntoViewIfNeeded()
    await picture('how well they chose')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('tgw-past-games'))?.length), 1, 'games kept in the browser')
    assert.deepEqual(problems, [], 'the console')
    console.log(`${engine}, ${screen}, ${width} by ${height}: played to the podium in ${ada.state.race.round} rounds, with ${[...kinds].join(', ')}`)
  } catch (error) {
    await tellWhatWasSeen(`${engine} ${screen}`)
    throw new Error(`${engine}, ${screen}: ${error.message}`, { cause: error })
  } finally {
    line.close()
    await page.context().close().catch((error) => console.error(error.message)) // must not hide what went wrong
  }
}

/** For one trial: what would have brought the sound back, on the page where it did not start. */
async function remedies(page) {
  const wait = (ms) => page.waitForTimeout(ms)
  const said = []
  const look = async (what) => said.push(`${what}: ${await page.evaluate(() => window.desks.map(({ state, currentTime }) => `${state} at ${currentTime}`).join(' | '))}`)
  await look('as it was')
  await page.evaluate(() => { window.desks[0].resume().catch(() => {}) })
  await wait(4000)
  await look('resumed without a press')
  await page.evaluate(() => { window.other = new AudioContext(); window.other.createGain().connect(window.other.destination); window.other.resume().catch(() => {}) })
  await wait(4000)
  await look('a second desk without a press')
  await page.keyboard.press('Shift')
  await page.getByText('Players').first().click().catch(() => {})
  await wait(4000)
  await look('another press')
  await page.evaluate(() => window.desks[0].suspend().then(() => window.desks[0].resume()).catch(() => {}))
  await wait(4000)
  await look('suspended and resumed')
  return `${said.join('\n')}\n${(await page.evaluate(() => window.soundStory())).join('\n')}`
}

const JOB = process.env.JOB ?? (process.env.SMOKE_BROWSER || 'chromium')
/** Also notes what became of the music's two players. */
function watchPlayers() {
  window.players = []
  const { play } = HTMLMediaElement.prototype
  HTMLMediaElement.prototype.play = function () {
    const answer = play.call(this)
    const at = Math.round(performance.now())
    answer.then(() => window.players.push(`play ${at} done ${Math.round(performance.now())}`), (error) => window.players.push(`play ${at} refused ${error.name}`))
    return answer
  }
}
async function trial(openServer) {
  const end = Date.now() + Number(process.env.TRIAL_MINUTES ?? 20) * 60_000
  const count = {}
  const one = async (key, own, url, screen, which) => {
    count[key] ??= { good: 0, bad: 0 }
    const ada = await sitAt(own, screen)
    await ada.page.addInitScript(watchPlayers)
    try {
      await begin(ada, url, screen, (what) => takePicture(ada, `${engine} ${screen} ${what}`))
      if (++count[key].good <= 2) console.log(`${key} GOOD ${(await ada.page.evaluate(() => [...window.soundStory(), ...window.players])).join(' / ')}`)
    } catch (error) {
      count[key].bad++
      const told = await remedies(ada.page).catch((e) => e.message)
      console.error(`${key} ${which} BAD ${`${error.message} REMEDIES ${told} PLAYERS ${await ada.page.evaluate(() => window.players.join(' / ')).catch(() => '')}`.replaceAll('\n', ' / ')}`)
    }
    await ada.page.context().close()
  }
  const round = async (key, env, screens, { game = false, name = engine } = {}, which = 0) => {
    const server = await openServer()
    const own = await playwright[name].launch({ env: { ...process.env, ...env }, args: name === 'chromium' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : [] })
    try {
      if (game) await play(own, server.url, 'laptop').catch((error) => console.error(`GAME ${error.message.slice(0, 200)}`))
      for (const screen of screens) await one(`${key} ${screen}`, own, server.url, screen, which)
    } finally {
      await own.close()
      await server.stop()
    }
  }
  const often = (lanes, task) => Promise.all(Array.from({ length: lanes }, async (_, lane) => { for (let i = 0; Date.now() < end; i++) await task(`${lane}.${i}`).catch((error) => console.error(`ROUND ${error.message.slice(0, 300)}`)) }))
  const hogs = (many) => Array.from({ length: many }, () => spawn('node', ['-e', 'for (;;) {}']))
  if (JOB === 'firefox') await often(1, (which) => round('real order', {}, ['upright', 'sideways'], { game: true }, which))
  if (JOB === 'webkit') {
    const busy = hogs(16)
    await often(3, (which) => round('busy', {}, ['laptop', 'upright', 'upright', 'upright'], {}, which))
    for (const each of busy) each.kill()
  }
  if (JOB === 'chromium') {
    const mute = `${work.path}/pulse`
    const open = []
    const silent = createServer((socket) => open.push(socket)).listen(mute)
    await round('no sinks', { GST_PLUGIN_FEATURE_RANK: 'pulsesink:NONE,alsasink:NONE,pipewiresink:NONE,fakesink:NONE,autoaudiosink:NONE' }, ['upright']).catch((e) => console.error(`ROUND ${e.message}`))
    await round('no answer', { PULSE_SERVER: `unix:${mute}` }, ['upright']).catch((e) => console.error(`ROUND ${e.message}`))
    const letGo = setInterval(() => { for (const socket of open.splice(0)) setTimeout(() => socket.destroy(), 12_000) }, 500)
    await round('late no', { PULSE_SERVER: `unix:${mute}` }, ['upright', 'laptop']).catch((e) => console.error(`ROUND ${e.message}`))
    clearInterval(letGo)
    silent.close()
    const busy = hogs(24)
    await often(3, (which) => round('chromium busy', {}, ['laptop'], { name: 'chromium' }, which))
    for (const each of busy) each.kill()
  }
  console.log(`${JOB} TRIAL ${JSON.stringify(count)}`)
}

const work = workFolder('tgw-bots-')
let server
let browser
try {
  const screens = process.env.SMOKE_SCREENS?.split(',') ?? Object.keys(SCREENS)
  for (const screen of screens) assert(Object.hasOwn(SCREENS, screen), `SMOKE_SCREENS has ${screen}, and may have ${Object.keys(SCREENS).join(', ')}`)
  const built = buildPage(work.path)
  const openServer = () => startServer({ page: built, work: work.path, tags: FULL ? '' : 'smoke' })
  if (!STARTS) server = await openServer()
  if (process.env.CI) execFileSync('npx', ['playwright', 'install', '--with-deps', 'webkit'], { stdio: 'inherit' })
  if (process.env.CI || process.env.TRIAL_MINUTES) { await trial(openServer); process.exit(0) }
  browser = await launch(engine)
  console.log(`In ${engine} ${browser.version()}`)
  let failed = 0
  for (const screen of screens) {
    await (STARTS ? beginOften(browser, openServer, screen) : play(browser, server.url, screen)).catch((error) => {
      failed++
      console.error(error)
    })
  }
  assert.equal(failed, 0, `${failed} of ${screens.length} ${STARTS ? 'screens' : 'games'} went wrong`)
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
