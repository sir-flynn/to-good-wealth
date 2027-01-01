// Somebody at the table, for the tools that play a game in a real browser: smoke.mjs and botGame.mjs.
import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { NAMES } from './names.mjs'
import { putTogether } from '../src/net/own.ts'
import { until } from './serve.mjs'

export const PATIENCE = 60_000 // without a graphics card, a scene that is new to the page can hold up everything else on it for half a minute
export const PRESS_PATIENCE = 5_000 // a button must be seen to stay still for two pictures, and without a graphics card each can take a second
const MAPS = /\/assets\/world\//
const TOWNS = /\/assets\/Towns-/ // their code
const pictures = process.env.SMOKE_PICTURES // a folder for pictures of what was seen, or nothing for none
const people = [] // everybody who has sat down, to say what each of them saw if it goes wrong

/** Somebody at the table: a browser of their own, and the latest state the server sent them. `more` is for the browser, and `settings` for the game. */
export async function sitDown(browser, name, viewport, { settings, ...more } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width < 768, ...more })
  const choices = JSON.stringify({ state: { quality: 'low', muted: true, ...settings }, version: 0 })
  await context.addInitScript((chosen) => localStorage.setItem('tgw-settings', chosen), choices)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { name, page, state: null, id: null, problems: [], maps: [], towns: [] }
  page.on('request', (request) => {
    if (MAPS.test(request.url())) person.maps.push(request.url())
    if (TOWNS.test(request.url())) person.towns.push(request.url())
  })
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') person.problems.push(message.text().slice(0, 300)) })
  page.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
    const message = JSON.parse(payload)
    if (message.type === 'joined') person.id = message.playerId
    if (message.type === 'state') person.state = putTogether(message.state, message.mine).state
  }))
  people.push(person)
  return person
}

/** Keeps a picture of the page, if anybody has asked for them. */
export async function takePicture({ page }, name) {
  if (!pictures) return
  mkdirSync(pictures, { recursive: true })
  await page.screenshot({ path: join(pictures, `${name.replace(/\W+/g, '-')}.png`), timeout: PATIENCE })
}

/** What everybody was looking at when it went wrong, since nobody can look into a browser that has gone. */
export async function tellWhatWasSeen(browser) {
  for (const person of people.filter(({ page }) => !page.isClosed())) {
    const { name, page, state, problems } = person
    await takePicture(person, `${browser} failed ${name}`).catch((error) => console.error(error.message))
    const words = await page.locator('body').innerText({ timeout: PRESS_PATIENCE }).catch((error) => error.message)
    const { width, height } = page.viewportSize()
    console.error(`${name}, on ${width} by ${height}, turn ${state?.turnNo}, ${state?.phase} ${state?.card?.kind ?? ''}:\n${words}\nThe console: ${problems.join('\n')}\n`)
  }
}

export const button = ({ page }, name) => page.getByRole('button', { name })
/** Opens the settings, or what else stands in the corner of a wide window and is in the settings on a small one. Returns what has the focus back in the end. */
export async function openCorner(person, name) {
  const [own, all] = [button(person, name), button(person, NAMES.corner)]
  await own.or(all).first().waitFor() // neither is there while a sheet is closing
  const inAll = !(await own.count())
  const opener = (inAll ? all : own).first()
  const press = async (what) => {
    await what.focus()
    await person.page.keyboard.press('Enter')
  }
  await press(opener)
  if (inAll && name !== NAMES.settings) await press(person.page.getByRole('dialog').getByRole('button', { name }))
  return opener
}
/** Reads what comes before the first turn, such as the opening or news of a bot that has its dream already: a small window with a card out has only what that is about. `to` is what there is to be then. */
export async function readAll(person, { to = NAMES.shares, patience } = {}) {
  await until(async () => {
    if (await button(person, to).count()) return true
    await button(person, NAMES.carryOnAlone).first().click({ timeout: PRESS_PATIENCE }).catch(() => {})
    return false
  }, 'the whole table', patience)
}
/** Opens what a thing has inside. Before a roll it first deals each card of its own that waits, which is closed again and answers nothing. */
export async function openThing(person, name, { touch } = {}) {
  const press = (what) => what[touch ? 'tap' : 'click']()
  const card = person.page.locator('#current-move dialog[open]')
  await press(button(person, name).first())
  while (await card.count()) {
    await press(card.getByRole('button', { name: NAMES.close }))
    await press(button(person, name).first())
  }
}
export const see = ({ page }, words) => page.getByText(words).first().waitFor()

export const isTheirMove = ({ state, id }) => state.phase !== 'over' && (state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id)

/** Settles with whoever takes them to court, by the line that opens the sheet of it. Nothing comes of it while there is other news to put away first. */
async function answerCase({ page }, buttons, touch) {
  const press = (what) => what[touch ? 'tap' : 'click']({ timeout: PRESS_PATIENCE }).then(() => true, () => false)
  const line = buttons.filter({ hasText: NAMES.sued })
  if (!(await line.count()) || !(await press(line.first()))) return false
  return press(page.getByRole('dialog').getByRole('button', { name: NAMES.settle }))
}

/**
 * Presses the last button that can be pressed, which always moves the game on, or buys the dream when that is possible. It answers only
 * the `state` that has been looked at: a slow press must not land on what came next, and put it away before anybody has read it. `touch` is for a phone.
 */
export async function takeTurn(person, state, { touch } = {}) {
  if (person.state !== state || !isTheirMove(person)) return
  const { page } = person
  const buttons = page.getByRole('region', { name: NAMES.yourMove }).getByRole('button')
  if (!(await buttons.count())) return // still moving: waiting on a button now could press one that turns the dream down
  if (state.phase === 'roll' && state.suits?.some(({ phase, toId }) => phase === 'served' && toId === person.id) && await answerCase(person, buttons, touch)) return // the dice are shut until then
  const win = buttons.filter({ hasText: NAMES.buyDream }).and(page.locator(':not([aria-disabled])'))
  const news = buttons.filter({ hasText: NAMES.carryOnAlone }) // about somebody else's dream, and in the way of the roll until it is read
  const target = (await win.count()) ? win : (await news.count()) ? news : state.phase === 'roll' ? buttons.filter({ hasText: NAMES.roll }).first() : buttons.and(page.locator(':not([aria-disabled])')).last()
  const found = await target.elementHandle({ timeout: PRESS_PATIENCE }).catch(() => null)
  if (person.state === state) await found?.[touch ? 'tap' : 'click']({ timeout: PRESS_PATIENCE }).catch(() => {}) // the card may have moved on, and its button with it; look again
  await found?.dispose() // or the page would keep the button, and the whole panel with it, for as long as it is open
}
