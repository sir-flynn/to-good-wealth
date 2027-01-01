// Plays one person against a bot, from the first page to the podium, on a laptop and on a phone held both ways: npm run smoke:bots
// SMOKE_BROWSER picks the browser, SMOKE_SCREENS some of the screens, SMOKE_PICTURES a folder for pictures of what was seen, and SMOKE_FULL=1
// plays every round of a short game, in place of one that starts at the way out of The Grind. SMOKE_STARTS=200 plays no game, and only sees the
// sound start that many times on each screen, SMOKE_ABREAST of them side by side.
import assert from 'node:assert/strict'
import { chosenBrowser, launch } from './browsers.mjs'
import { lifeline } from './lifeline.mjs'
import { NAMES } from './names.mjs'
import { button, isTheirMove, openCorner, PATIENCE, PRESS_PATIENCE, readAll, see, sitDown, takePicture, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, startServer, until, workFolder } from './serve.mjs'

const FULL = process.env.SMOKE_FULL === '1'
const STARTS = Number(process.env.SMOKE_STARTS ?? 0)
const ABREAST = Number(process.env.SMOKE_ABREAST ?? 4)
const GAME_PATIENCE = (FULL ? 45 : 5) * 60_000
const SCREENS = {
  laptop: { width: 1366, height: 768, keyboard: true },
  upright: { width: 390, height: 844, moves: true },
  sideways: { width: 844, height: 390 },
  wide: { width: 1920, height: 1080, keyboard: true }, // only when it is asked for
}
const SHEETS = [['Money', NAMES.money], ['Shares', NAMES.shares], ['Passport', NAMES.passport], ['Dream', NAMES.picture], ['Race', NAMES.race], ['Everybody', NAMES.everybody], ['Settings', NAMES.settings], ['Help', NAMES.help]]
const GAMES_A_SERVER = 5 // that one address may have open
const SOUND_FILE = /\/AudioDirector-[^/]*\.js$/
const FEWEST_COLOURS = 60 // of the 32,768 that are told apart
const OFFLINE = /WebSocket|wss?:\/\/|^Failed to load resource/ // what browsers say of a line that has gone
const engine = chosenBrowser()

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
      tell(`built, ${this.state}, ${this.sinkId?.type ? 'for nobody yet' : 'for the sound device'}, ${now()}`)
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


/** Waits for the sound, whose clock must move too, as Chromium says “running” before its device has answered. If it does not come, it says what became of it. */
async function hearItStart(page) {
  await until(() => page.evaluate(() => window.desks[0]?.state === 'running' && window.desks[0].currentTime > 0), 'the sound to start').catch(async (error) => {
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

/** What to do next is said in short words, which are read at a glance only if each button keeps to one line. */
async function checkButtons({ page }, names) {
  for (const name of names) {
    const lines = await page.getByRole('button', { name, exact: true }).evaluate((element) => {
      const words = document.createRange()
      words.selectNodeContents(element)
      return new Set([...words.getClientRects()].map(({ top }) => Math.round(top))).size
    })
    assert.equal(lines, 1, `the lines that "${name}" takes`)
  }
}

/** Bots agree to carry on at once, so the question that people get is put together here from its own styles, on the narrowest phone. */
async function checkQuestion(ada) {
  const { page } = ada
  await page.setViewportSize({ width: 320, height: 640 })
  await button(ada, NAMES.carryOnLiving).evaluate((carryOn) => {
    const rules = [...document.styleSheets].flatMap((sheet) => [...sheet.cssRules])
    // the games kept on a device ask too, by a style of the same name whose buttons may shrink
    const [, name] = rules.filter(({ style }) => style?.flexShrink === '0').map(({ selectorText }) => /^\.(\S*asked\S*) button$/.exec(selectorText)).find(Boolean)
    const question = document.createElement('div')
    question.className = name
    for (const words of ['Carry on too', 'No, thank you']) {
      const answer = carryOn.cloneNode()
      answer.textContent = words
      question.append(answer)
    }
    carryOn.before(question)
  })
  await checkButtons(ada, ['Carry on too', 'No, thank you'])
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
    const inCorner = name === NAMES.settings || name === NAMES.help
    const opener = inCorner ? await openCorner(person, name) : button(person, name).first()
    if (!inCorner) {
      await opener.focus() // which waits for it, and fails without it
      await page.keyboard.press('Enter')
    }
    const sheet = page.getByRole('dialog')
    await sheet.waitFor()
    await until(() => sheet.evaluate((one) => one.getAnimations().length === 0), `${what} to have opened`) // it grows out of its thing first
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
  await person.page.getByRole('region', { name: NAMES.move }).waitFor()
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
  await page.getByRole('region', { name: NAMES.yourMove }).getByRole('listitem').getByRole('button').first().click({ timeout: PRESS_PATIENCE }).catch(() => {})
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

/**
 * One press must be enough for the sound, however early it comes. What decides what to play is in a file of its own, and is held back here
 * until after the press, as it is on a slow line. There are no pictures of this, as WebKit may not take one while a file is held back.
 */
async function pressEarly(ada, url, screen) {
  const { page } = ada
  let letThrough
  let held = 0
  const pressed = new Promise((resolve) => { letThrough = resolve })
  await page.route(SOUND_FILE, async (route) => {
    held++
    await pressed
    await route.continue()
  })
  await page.goto(url, { waitUntil: 'commit' }) // the page has not finished loading while a file is held back
  await page.getByLabel(NAMES.yourName).fill('Ada')
  await pressOn(screen, ada, 'Create a game')
  await until(() => ada.state?.phase === 'lobby', 'the lobby')
  assert(held, 'The file that the sound waits for has another name now')
  letThrough()
  await hearItStart(page)
}

/** Presses early again and again, several side by side, as what goes wrong once in twenty is not seen in one game. */
async function pressOften(browser, openServer, screen) {
  let begun = 0
  let started = 0
  const pressOnce = async (which, server) => {
    const ada = await sitAt(browser, screen)
    try {
      await pressEarly(ada, server.url, screen)
      started++
    } catch (error) {
      console.error(`${engine}, ${screen}, start ${which}: ${error.message}`)
    } finally {
      await ada.page.context().close()
    }
  }
  const keepPressing = async () => {
    while (begun < STARTS) {
      const server = await openServer()
      try {
        for (let i = 0; i < GAMES_A_SERVER && begun < STARTS; i++) await pressOnce(++begun, server)
      } finally {
        await server.stop()
      }
    }
  }
  await Promise.all(Array.from({ length: ABREAST }, keepPressing))
  console.log(`${engine}, ${screen}: the sound started ${started} times in ${begun}, ${ABREAST} abreast`)
  assert.equal(started, begun, 'starts with sound')
}

async function play(browser, server, screen) {
  const { width, height } = SCREENS[screen]
  const line = await lifeline(server)
  const early = await sitAt(browser, screen)
  const ada = await sitAt(browser, screen)
  const { page, problems } = ada
  page.on('requestfailed', (request) => { if (!breaking) problems.push(`${request.url()} ${request.failure()?.errorText}`) })
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.url()} ${response.status()}`) })
  let breaking = false // the line or the page is being broken on purpose, which every browser grumbles about
  let taken = 0
  const picture = (what) => takePicture(ada, `${engine} ${screen} ${String(++taken).padStart(2, '0')} ${what}`)
  const press = (name) => pressOn(screen, ada, name)
  try {
    await pressEarly(early, line.url, screen)
    await button(early, NAMES.leave).click() // which gives back one of the few games that an address may have open
    await button(early, NAMES.create).waitFor()
    await early.page.context().close()

    await page.goto(line.url)
    await page.getByLabel(NAMES.yourName).waitFor()
    await page.locator('canvas').waitFor()
    await picture('welcome')
    await checkPage(ada, 'The first page')
    assert.equal(await page.evaluate(() => window.desks.length), 0, 'Sound was begun before anybody pressed anything')
    await page.getByLabel(NAMES.yourName).fill('Ada')
    await press(NAMES.create)
    await until(() => ada.state?.phase === 'lobby', 'the lobby')
    await hearItStart(page)
    await page.getByText('Unpacking the pieces').waitFor({ state: 'detached' })
    await picture('lobby')
    await checkPage(ada, 'The lobby')
    await checkDrawn(ada, 'The lobby')

    await page.getByRole('radio', { name: NAMES.shortRace }).click({ force: true }) // the server's answer is what marks it
    await until(() => ada.state.race.length === 'short', 'a short race')
    await press(NAMES.addBot)
    await until(() => ada.state.players.length === 2, 'a bot')
    await press(NAMES.start)
    await until(() => ada.state.phase !== 'lobby', 'the game to start')
    await page.getByRole('region', { name: NAMES.move }).waitFor()
    await picture('opening')
    await checkPage(ada, 'The game')
    await checkDrawn(ada, 'The game')
    // with the dice in hand nothing more can come: a bot that goes first may win its dream, and on a small window that news leaves only two things out
    if (!SCREENS[screen].keyboard) await readAll(ada, { to: NAMES.roll, patience: 2 * PATIENCE })
    await checkSheets(ada, picture)
    breaking = true
    await checkDrop(ada, line)
    await checkReload(ada) // which gives up whatever the page was fetching
    breaking = false
    await checkDrawn(ada, 'The game after a reload')
    await button(ada, NAMES.carryOn).first().click()

    const kinds = new Set()
    await until(async () => {
      const { state } = ada
      if (state.phase === 'over') return true
      const kind = state.card?.kind
      const answers = page.getByRole('region', { name: NAMES.yourMove }).getByRole('button')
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
    await press(NAMES.skipToResults)
    await page.getByRole('list', { name: NAMES.podium }).waitFor()
    await picture('podium')
    await checkPage(ada, 'The podium')
    await page.getByRole('heading', { name: NAMES.howYouChose }).scrollIntoViewIfNeeded()
    await picture('how well they chose')
    assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('tgw-past-games'))?.length), 1, 'games kept in the browser')
    await checkButtons(ada, [NAMES.carryOnLiving, NAMES.playAgain, NAMES.leave])
    if (screen === 'upright') await checkQuestion(ada)
    assert.deepEqual(problems, [], 'the console')
    console.log(`${engine}, ${screen}, ${width} by ${height}: played to the podium in ${ada.state.race.round} rounds, with ${[...kinds].join(', ')}`)
  } catch (error) {
    await tellWhatWasSeen(`${engine} ${screen}`)
    throw new Error(`${engine}, ${screen}: ${error.message}`, { cause: error })
  } finally {
    line.close()
    await early.page.context().close().catch((error) => console.error(error.message))
    await page.context().close().catch((error) => console.error(error.message)) // must not hide what went wrong
  }
}

const work = workFolder('tgw-bots-')
let server
let browser
try {
  const screens = process.env.SMOKE_SCREENS?.split(',') ?? Object.keys(SCREENS).filter((screen) => screen !== 'wide')
  for (const screen of screens) assert(Object.hasOwn(SCREENS, screen), `SMOKE_SCREENS has ${screen}, and may have ${Object.keys(SCREENS).join(', ')}`)
  const built = buildPage(work.path)
  const openServer = () => startServer({ page: built, work: work.path, tags: FULL ? '' : 'smoke' })
  if (!STARTS) server = await openServer()
  browser = await launch(engine)
  console.log(`In ${engine} ${browser.version()}`)
  let failed = 0
  for (const screen of screens) {
    await (STARTS ? pressOften(browser, openServer, screen) : play(browser, server.url, screen)).catch((error) => {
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
