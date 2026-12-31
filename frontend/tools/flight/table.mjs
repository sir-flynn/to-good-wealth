// Somebody at a real table who can fly away from it, for flight.mjs and its scenes.
import { until } from '../serve.mjs'

/** For the slowest thing there is: a first journey drawn without a graphics card. */
export const PATIENCE = 300_000

/** Counts what is on the graphics card, and how long each picture takes. */
function watch(quality) {
  localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true }, version: 0 }))
  const kept = window.kept = { textures: 0, buffers: 0, programs: 0, targets: 0 }
  const card = WebGL2RenderingContext.prototype
  for (const [make, drop, what] of [['createTexture', 'deleteTexture', 'textures'], ['createBuffer', 'deleteBuffer', 'buffers'], ['createProgram', 'deleteProgram', 'programs'], ['createFramebuffer', 'deleteFramebuffer', 'targets']]) {
    const [making, dropping] = [card[make], card[drop]]
    card[make] = function () { kept[what]++; return making.call(this) }
    card[drop] = function (thing) { if (thing) kept[what]--; return dropping.call(this, thing) }
  }
  window.broken = []
  document.addEventListener('securitypolicyviolation', ({ violatedDirective, blockedURI }) => window.broken.push(`${violatedDirective}: ${blockedURI}`))
  window.pictures = []
  let last = 0
  const fence = card.fenceSync // made once for each picture of a journey, so that they do not pile up: see src/scene/pace/backlog.ts
  card.fenceSync = function (...how) {
    const now = performance.now()
    if (last) window.pictures.push(now - last)
    last = now
    return fence.apply(this, how)
  }
}

export const button = ({ tab }, name) => tab.getByRole('button', { name })
export const says = ({ tab }, words) => tab.getByRole('status').filter({ hasText: words }).first().waitFor({ timeout: PATIENCE })
export const away = ({ tab }) => tab.getByRole('complementary', { name: 'Away from the board' })
/** The game's panels can be seen and pressed. */
export const atTheBoard = ({ tab }) => tab.evaluate(() => !document.querySelector('[inert]') && !document.querySelector('aside[aria-label="Away from the board"]'))
export const isTheirMove = ({ state, id }) => (state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id)

/** A browser of their own, and the latest state the server sent them. Whoever only plays along wants no movement, and so fetches no maps. */
export async function open(browser, name, { level, size, still, touch = false }) {
  const context = await browser.newContext({ viewport: size, hasTouch: touch, isMobile: touch, reducedMotion: still ? 'reduce' : 'no-preference' })
  const person = { name, context, tab: await context.newPage(), problems: [], asked: [], state: null, id: null }
  const { tab, problems, asked } = person
  context.on('request', (request) => { if (!/^(blob|data):/.test(request.url())) asked.push(request.url()) })
  tab.setDefaultTimeout(PATIENCE)
  tab.on('pageerror', (error) => problems.push(error.message))
  tab.on('console', (message) => { if (message.type() === 'error' || /could not be made|Taken off/.test(message.text())) problems.push(message.text().slice(0, 400)) })
  tab.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
    const message = JSON.parse(payload)
    if (message.type === 'joined') person.id = message.playerId
    if (message.type === 'state') person.state = message.state
  }))
  await tab.addInitScript(watch, level)
  return person
}

/** Starts a game against a bot. */
export async function sitDown(browser, url, how) {
  const person = await open(browser, 'Ada', how)
  await person.tab.goto(url)
  await person.tab.getByLabel('Your name').fill('Ada')
  await button(person, 'Create a game').click()
  await button(person, 'Add a bot').click()
  await button(person, 'Start the game').click()
  await person.tab.getByRole('region', { name: /move$/ }).waitFor()
  return person
}

/** Starts a game with somebody else, who joins by the link. */
export async function sitDownTogether(browser, url, how) {
  const ada = await open(browser, 'Ada', how)
  await ada.tab.goto(url)
  await ada.tab.getByLabel('Your name').fill('Ada')
  await button(ada, 'Create a game').click()
  await until(() => ada.state, 'the lobby', PATIENCE)
  const ben = await open(browser, 'Ben', { ...how, level: 'low', still: true })
  await ben.tab.goto(`${url}play/${ada.state.code}`)
  await ben.tab.getByLabel('Your name').fill('Ben')
  await button(ben, `Join game ${ada.state.code}`).click()
  await button(ben, "I'm ready").click()
  await button(ada, 'Start the game').click()
  for (const person of [ada, ben]) await button(person, 'Carry on').click() // the drawing of lots
  return [ada, ben]
}

/** Opens the list of places by the keyboard, as somebody would who cannot press the globe. */
export async function lookRound(person) {
  const door = button(person, 'Look round the world')
  await door.waitFor({ state: 'attached' })
  await door.focus()
  await person.tab.keyboard.press('Enter')
  await person.tab.getByRole('dialog', { name: 'Look round the world' }).waitFor()
}

/** Without a graphics card nothing of the world is fetched until the player says so. */
export async function wantTheWorld(person) {
  await lookRound(person)
  const fetch = button(person, 'Fetch them all the same')
  if (!(await fetch.isVisible())) return
  await fetch.click()
  await lookRound(person)
}

export async function askToGo(person, to = '') {
  const { tab } = person
  await wantTheWorld(person)
  await (to ? tab.getByRole('button', { name: `Fly there, to ${to}`, exact: true }) : button(person, 'Fly there').first()).click()
}

export async function setOff(person, to) {
  await askToGo(person, to)
  await says(person, /^Flying to/)
}

export const arrived = (person) => away(person).getByText('Drag to look round').waitFor({ timeout: PATIENCE })
export const home = (person) => until(() => atTheBoard(person), 'the board', PATIENCE)
