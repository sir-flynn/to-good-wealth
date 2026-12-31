// Plays one person against a bot, from the first page to the podium, on a laptop and on a phone held both ways: npm run smoke:bots
// SMOKE_BROWSER picks the browser, SMOKE_SCREENS some of the screens, SMOKE_PICTURES a folder for pictures of what was seen, and SMOKE_FULL=1
// plays every round of a short game, in place of one that starts at the way out of The Grind.
import assert from 'node:assert/strict'
import { chosenBrowser, launch } from './browsers.mjs'
import { lifeline } from './lifeline.mjs'
import { button, isTheirMove, PRESS_PATIENCE, see, sitDown, takePicture, takeTurn, tellWhatWasSeen } from './player.mjs'
import { buildPage, startServer, until, workFolder } from './serve.mjs'

const FULL = process.env.SMOKE_FULL === '1'
const GAME_PATIENCE = (FULL ? 45 : 5) * 60_000
const SCREENS = {
  laptop: { width: 1366, height: 768, keyboard: true },
  upright: { width: 390, height: 844, moves: true },
  sideways: { width: 844, height: 390 },
}
const SHEETS = [['Money', /Money and loans|^£/], ['Shares', /Stock market/], ['Passport', /^Passport/], ['Settings', 'Settings'], ['Help', 'How to play']]
const engine = chosenBrowser()

/** Notes when the page first makes a sound desk, and whether anybody had pressed anything by then. */
function watchSound() {
  const Real = window.AudioContext
  window.sound = { supported: Boolean(Real), desks: [], pressed: false }
  for (const kind of ['pointerdown', 'keydown']) window.addEventListener(kind, () => { window.sound.pressed = true }, { capture: true })
  if (!Real) return
  window.AudioContext = class extends Real {
    constructor(...options) {
      super(...options)
      window.sound.desks.push({ desk: this, early: !window.sound.pressed })
    }
  }
}

const hearing = (page) => page.evaluate(() => ({ supported: window.sound.supported, desks: window.sound.desks.map(({ desk, early }) => ({ state: desk.state, early })) }))

/** Nothing may stick out sideways, and the picture has to have been drawn. */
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

/** Every sheet fits the screen, holds the focus, and gives it back when Escape closes it. */
async function checkSheets(person, picture) {
  const { page } = person
  const { width, height } = page.viewportSize()
  for (const [what, name] of SHEETS) {
    const opener = button(person, name).first()
    if (!(await opener.count())) continue
    await opener.focus()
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
  line.cut()
  await see(person, /^Connection lost/)
  line.mend()
  await person.page.getByText(/^Connection lost/).waitFor({ state: 'detached' })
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

async function play(browser, server, screen) {
  const { width, height, keyboard, moves } = SCREENS[screen]
  const phone = !keyboard
  const line = await lifeline(server)
  const ada = await sitDown(browser, 'Ada', { width, height }, {
    settings: { muted: false },
    hasTouch: phone,
    reducedMotion: moves ? 'no-preference' : 'reduce',
    ...(phone && engine !== 'firefox' && { isMobile: true, deviceScaleFactor: 2 }), // Playwright has no phones in Firefox
  })
  const { page, problems } = ada
  await page.addInitScript(watchSound)
  page.on('requestfailed', (request) => { if (!breaking) problems.push(`${request.url()} ${request.failure()?.errorText}`) })
  page.on('response', (response) => { if (response.status() >= 400) problems.push(`${response.url()} ${response.status()}`) })
  let breaking = false // the line or the page is being broken on purpose, which every browser grumbles about
  let taken = 0
  const picture = (what) => takePicture(ada, `${engine} ${screen} ${String(++taken).padStart(2, '0')} ${what}`)
  const press = (name) => (keyboard ? pressByKeyboard(ada, name) : button(ada, name).first().tap())
  try {
    await page.goto(line.url)
    await page.getByLabel('Your name').waitFor()
    await page.locator('canvas').waitFor()
    await picture('welcome')
    await checkPage(ada, 'The first page')
    assert.deepEqual((await hearing(page)).desks, [], 'Sound was begun before anybody pressed anything')
    await page.getByLabel('Your name').fill('Ada')
    await press('Create a game')
    await until(() => ada.state?.phase === 'lobby', 'the lobby')
    const { supported } = await hearing(page)
    if (supported) await until(async () => (await hearing(page)).desks[0]?.state === 'running', 'the sound to start')
    else console.log(`${engine} has no sound here`)
    await page.getByText('Unpacking the pieces').waitFor({ state: 'detached' })
    await picture('lobby')
    await checkPage(ada, 'The lobby')

    await page.getByRole('radio', { name: /^Short/ }).click({ force: true }) // the server's answer is what marks it
    await until(() => ada.state.race.length === 'short', 'a short race')
    await press('Add a bot')
    await until(() => ada.state.players.length === 2, 'a bot')
    await press('Start the game')
    await until(() => ada.state.phase !== 'lobby', 'the game to start')
    await page.getByRole('region', { name: /move$/ }).waitFor()
    await picture('opening')
    await checkPage(ada, 'The game')
    await checkSheets(ada, picture)
    assert.deepEqual(problems, [], 'the console before the line was cut')
    breaking = true
    await checkDrop(ada, line)
    problems.length = 0
    await checkReload(ada) // which gives up whatever the page was fetching
    breaking = false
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
    assert.deepEqual(problems, [], 'the console')
    console.log(`${engine}, ${screen}, ${width} by ${height}: played to the podium in ${ada.state.race.round} rounds, with ${[...kinds].join(', ')}`)
  } catch (error) {
    await tellWhatWasSeen(`${engine} ${screen}`)
    throw new Error(`${engine}, ${screen}: ${error.message}`, { cause: error })
  } finally {
    await page.context().close()
    line.close()
  }
}

const work = workFolder('tgw-bots-')
let server
let browser
try {
  const screens = process.env.SMOKE_SCREENS?.split(',') ?? Object.keys(SCREENS)
  for (const screen of screens) assert(Object.hasOwn(SCREENS, screen), `SMOKE_SCREENS has ${screen}, and may have ${Object.keys(SCREENS).join(', ')}`)
  server = await startServer({ page: buildPage(work.path), work: work.path, tags: FULL ? '' : 'smoke' })
  browser = await launch(engine)
  console.log(`In ${engine} ${browser.version()}`)
  let failed = 0
  for (const screen of screens) {
    await play(browser, server.url, screen).catch((error) => {
      failed++
      console.error(error)
    })
  }
  assert.equal(failed, 0, `${failed} of ${screens.length} games went wrong`)
} finally {
  await browser?.close()
  await server?.stop()
  work.remove()
}
