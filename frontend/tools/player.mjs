// Somebody at the table, for the tools that play a game in a real browser: smoke.mjs and botGame.mjs.
export const PATIENCE = 60_000 // without a graphics card, a scene that is new to the page can hold up everything else on it for half a minute
export const PRESS_PATIENCE = 5_000 // a button must be seen to stay still for two pictures, and without a graphics card each can take a second

/** Somebody at the table: a browser of their own, and the latest state the server sent them. `more` is for the browser, and `settings` for the game. */
export async function sitDown(browser, name, viewport, { settings, ...more } = {}) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width < 768, ...more })
  const choices = JSON.stringify({ state: { quality: 'low', muted: true, ...settings }, version: 0 })
  await context.addInitScript((chosen) => localStorage.setItem('tgw-settings', chosen), choices)
  const page = await context.newPage()
  page.setDefaultTimeout(PATIENCE)
  const person = { name, page, state: null, id: null, problems: [] }
  page.on('pageerror', (error) => person.problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error') person.problems.push(message.text().slice(0, 300)) })
  page.on('websocket', (socket) => socket.on('framereceived', ({ payload }) => {
    const message = JSON.parse(payload)
    if (message.type === 'joined') person.id = message.playerId
    if (message.type === 'state') person.state = message.state
  }))
  return person
}

export const button = ({ page }, name) => page.getByRole('button', { name })
export const see = ({ page }, words) => page.getByText(words).first().waitFor()

export const isTheirMove = ({ state, id }) => state.phase !== 'over' && (state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id)

/**
 * Presses the last button that can be pressed, which always moves the game on, or buys the dream when that is possible. It answers only
 * the `state` that has been looked at: a slow press must not land on what came next, and put it away before anybody has read it.
 */
export async function takeTurn(person, state) {
  if (person.state !== state || !isTheirMove(person)) return
  const { page } = person
  const buttons = page.getByRole('region', { name: 'Your move' }).getByRole('button')
  if (!(await buttons.count())) return // still moving: waiting on a button now could press one that turns the dream down
  const win = buttons.filter({ hasText: /^Buy (?!it|a stake)/ }).and(page.locator(':not([aria-disabled])'))
  const news = buttons.filter({ hasText: /^Carry on$/ }) // about somebody else's dream, and in the way of the roll until it is read
  const target = (await win.count()) ? win : (await news.count()) ? news : state.phase === 'roll' ? buttons.filter({ hasText: /^Roll/ }).first() : buttons.and(page.locator(':not([aria-disabled])')).last()
  const found = await target.elementHandle({ timeout: PRESS_PATIENCE }).catch(() => null)
  if (person.state !== state) return
  await found?.click({ timeout: PRESS_PATIENCE }).catch(() => {}) // the card may have moved on, and its button with it; look again
}
