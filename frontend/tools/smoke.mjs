// Plays a shortened game in a real browser against the real server: npm run smoke
// Two people join by link, buy their dreams and answer the press. One wins and leaves, the other reloads, and is still able to start again.
import assert from 'node:assert/strict'
import { execFileSync, spawn } from 'node:child_process'
import { mkdtempSync, rmSync } from 'node:fs'
import { createServer } from 'node:net'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'

const PATIENCE = 30_000
const root = fileURLToPath(new URL('../..', import.meta.url))
const work = mkdtempSync(join(tmpdir(), 'tgw-smoke-'))
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

const freePort = () => new Promise((resolve) => {
  const probe = createServer().listen(0, () => {
    const { port } = probe.address()
    probe.close(() => resolve(port))
  })
})

async function until(check, what) {
  for (const end = Date.now() + PATIENCE; Date.now() < end; await sleep(50)) {
    const found = await check()
    if (found) return found
  }
  throw new Error(`Gave up waiting for ${what}`)
}

async function startServer() {
  const run = (command, args, cwd) => execFileSync(command, args, { cwd, stdio: 'inherit' })
  run('npx', ['vite', 'build', '--logLevel', 'warn', '--outDir', join(work, 'dist')], join(root, 'frontend'))
  run('go', ['build', '-tags', 'smoke', '-o', join(work, 'server'), './cmd/server'], join(root, 'backend'))
  const port = await freePort()
  const server = spawn(join(work, 'server'), { env: { ...process.env, PORT: port, STATIC_DIR: join(work, 'dist') }, stdio: 'ignore' })
  const url = `http://localhost:${port}/`
  await until(() => fetch(`${url}healthz`).then((r) => r.ok, () => false), 'the server')
  return { url, stop: () => server.kill() }
}

/** Somebody at the table: a browser of their own, and the latest state the server sent them. */
async function sitDown(browser, name, viewport) {
  const context = await browser.newContext({ viewport, reducedMotion: 'reduce', hasTouch: viewport.width < 768 })
  await context.addInitScript(() => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality: 'low', muted: true }, version: 0 })))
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

const button = ({ page }, name) => page.getByRole('button', { name })
const see = ({ page }, words) => page.getByText(words).first().waitFor()

/** Presses the last button on offer, which always moves the game on, or buys the dream when that is possible. */
async function takeTurn({ page, state, id }) {
  const theirs = state.phase === 'card' ? state.waiting.includes(id) : state.turnId === id
  if (state.phase === 'over' || !theirs) return
  const buttons = page.getByRole('region', { name: 'Your move' }).getByRole('button')
  if (!(await buttons.count())) return // still moving: waiting on a button now could press one that turns the dream down
  const win = buttons.filter({ hasText: /^Buy (?!it|a stake)/ })
  const target = (await win.count()) ? win : state.phase === 'roll' ? buttons.first() : buttons.last()
  await target.click({ timeout: 1000 }).catch(() => {}) // the card may have moved on; look again
}

/** On a small phone on its side, the lobby's tabs share a line with the mute button. */
async function checkSmallLobby({ page }) {
  const usual = page.viewportSize()
  await page.setViewportSize({ width: 667, height: 375 })
  const tab = await page.getByRole('tab', { name: 'Your dream' }).boundingBox()
  const mute = await page.getByRole('button', { name: /sound/ }).boundingBox()
  assert(tab.x + tab.width <= mute.x, 'The mute button covers a tab')
  await page.setViewportSize(usual)
}

async function play(browser, url) {
  const ada = await sitDown(browser, 'Ada', { width: 1440, height: 900 })
  await ada.page.goto(url)
  await ada.page.getByLabel('Your name').fill('Ada')
  await button(ada, 'Create a game').click()
  await until(() => ada.state, 'the lobby')

  const bea = await sitDown(browser, 'Bea', { width: 390, height: 844 })
  await bea.page.goto(`${url}?room=${ada.state.code}`)
  await bea.page.getByLabel('Your name').fill('Bea')
  await button(bea, `Join game ${ada.state.code}`).click()
  await until(() => ada.state.players.length === 2, 'Bea to join')
  await checkSmallLobby(ada)
  await button(ada, 'Start the game').click()
  await until(() => ada.state.phase !== 'lobby', 'the game to start')

  const first = [ada, bea].find(({ id }) => id === ada.state.turnId)
  await see(first, 'Welcome to The Good Life')
  await until(async () => {
    for (const person of [ada, bea]) await takeTurn(person)
    return ada.state.phase === 'over'
  }, 'somebody to win')

  const [winner, other] = ada.state.winnerId === ada.id ? [ada, bea] : [bea, ada]
  await see(winner, /^You win with \d+ points/)
  await button(winner, 'Leave').click()
  await see(winner, 'Free to play')
  await see(other, 'The winner has left the table.')
  await other.page.reload()
  await see(other, `${winner.name} wins`)
  await button(other, 'Play again together').click()
  await until(() => other.state.phase === 'lobby', 'the lobby after a rematch')
  await button(other, 'Add a bot').click()
  await until(() => other.state.players.length === 2, 'a bot')
  await button(other, 'Start the game').click()
  await other.page.getByRole('region', { name: /move$/ }).waitFor()
  for (const { name, problems } of [ada, bea]) assert.deepEqual(problems, [], `${name}'s console`)
}

let server
let browser
try {
  server = await startServer()
  browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  await play(browser, server.url)
  console.log('The whole journey works.')
} finally {
  await browser?.close()
  server?.stop()
  rmSync(work, { recursive: true, force: true })
}
