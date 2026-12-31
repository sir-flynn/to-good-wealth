// For now: measures every question from the press on a small phone on its side.
import { readFileSync } from 'node:fs'
import { chosenBrowser, launch } from './browsers.mjs'
import { button, isTheirMove, sitDown, takePicture, takeTurn } from './player.mjs'
import { buildPage, startServer, until, workFolder } from './serve.mjs'

const work = workFolder('tgw-fit-')
const server = await startServer({ page: buildPage(work.path), work: work.path, tags: 'smoke' })
const browser = await launch(chosenBrowser())
const { situations } = JSON.parse(readFileSync('../backend/internal/game/content/publicity.json', 'utf8'))
let ada, page
for (let game = 1; ; game++) {
  if (game > 25) throw new Error('no question in nine games')
  ada = await sitDown(browser, 'Ada', { width: 667, height: 375 }, { hasTouch: false })
  page = ada.page
  await page.goto(server.url)
  await page.getByLabel('Your name').fill('Ada')
  await button(ada, 'Create a game').click()
  await until(() => ada.state?.phase === 'lobby', 'lobby')
  await page.getByRole('tab', { name: 'Your dream' }).click()
  await page.getByRole('radio', { name: 'Invisible House' }).click({ force: true })
  await until(() => ada.state.players[0].dreamId === 'invisible-house', 'the dream')
  await button(ada, 'Add a bot').click()
  await until(() => ada.state.players.length === 2, 'bot')
  await button(ada, 'Start the game').click()
  await until(() => ada.state.phase !== 'lobby', 'start')
  const found = await until(async () => {
    const { state } = ada
    if (state.phase === 'over') return 'over'
    if (state.card?.publicity?.answers.length === 4 && !state.card.publicity.outcome && !state.card.publicity.costs && isTheirMove(ada)) return 'question'
    await takeTurn(ada, state)
  }, 'a question', 200_000).catch(async (error) => { console.log(error.message, ada.state.phase, ada.state.card, await page.locator('body').innerText()); return 'stuck' })
  console.log('GAME', game, found)
  if (found === 'question') break
  if (found === 'over') { await button(ada, 'Skip to the results').click(); await button(ada, 'Leave').click() }
  await page.context().close()
}
await page.getByRole('region', { name: 'Your move' }).getByText(ada.state.card.body).waitFor()
await takePicture(ada, `${chosenBrowser()} as it came`)
await page.setViewportSize({ width: 1366, height: 650 })
await page.waitForTimeout(1500)
await page.setViewportSize({ width: 667, height: 375 }, { hasTouch: false })
await page.waitForTimeout(1500)
const told = await page.evaluate(({ card, situations }) => {
  const move = document.querySelector('section[aria-label="Your move"]')
  const find = (words) => [...move.querySelectorAll('h2,p,button')].find((e) => e.textContent.trim() === words)
  const title = find(card.title), story = find(card.body), buttons = card.publicity.answers.map(find)
  const out = []
  const box = story.closest('[class*=content]')
  for (const s of situations) for (const v of s.versions) for (const turn of [0, 1, 2]) {
    title.textContent = s.title
    story.textContent = v.body
    s.answers.forEach((_, i) => { if (buttons[i]) buttons[i].textContent = s.answers[(i + turn) % s.answers.length].label })
    if (buttons.length > s.answers.length) buttons.at(-1).textContent = 'Say nothing at all'
    const [p, st, f, l] = [move, story, buttons[0], buttons.at(-1)].map((e) => e.getBoundingClientRect())
    out.push({ title: s.title, hidden: box.scrollHeight - box.clientHeight, bar: box.offsetWidth - box.clientWidth, seen: [...box.querySelectorAll('p,h2')].map((e) => e.textContent.slice(0, 40)), over: +(st.bottom - f.top).toFixed(1), story: st.height, lines: st.height / parseFloat(getComputedStyle(story).lineHeight), panel: [p.top, p.bottom], answers: [f.top, l.bottom], head: title.getBoundingClientRect().height })
  }
  return out
}, { card: ada.state.card, situations })
for (const t of told.sort((x, y) => y.over - x.over).slice(0, 9)) console.log('FIT', JSON.stringify(t))
console.log('FIT cut', told.filter((t) => t.hidden > 1).length); console.log('FIT count', told.filter((t) => t.over > 0).length, 'of', told.length)
await browser.close()
await server.stop()
work.remove()
