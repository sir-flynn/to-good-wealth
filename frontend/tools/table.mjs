// Draws every moment on the table at every size, with made-up states and no server, board or graphics card, and measures it: npm run table [words in a name]
// It fails when something is cut, outside, under something else, too small or too pale, when an answer has to be scrolled to, or when a thing stands
// more than 2px from where it is drawn: tools/table/drawn.mjs. TABLE_PICTURES is a folder for pictures of it all, TABLE_SIZES some of the sizes, such
// as 390x664,1366x768, and -- --keys goes through each moment with the keyboard and writes the order beside the pictures. What moves is looked at
// after all that, and by itself with -- --motion: tools/table/motions.mjs.
import { mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { chromium } from 'playwright'
import { build, preview } from 'vite'
import { frontend, workFolder } from './serve.mjs'
import { drawnIn } from './table/drawn.mjs'
import { goThrough } from './table/keys.mjs'
import { boxes, wrongs } from './table/measure.mjs'
import { lookAtMotions } from './table/motions.mjs'
import { faults, MARK, THUMB } from './touch.mjs'
import { world } from './world/plugin.mjs'

/** These must be right before a piece goes in, whatever else has to wait. */
const FIRST = ['1366x768', '390x664', '390x844', '667x375']
const SIZES = [...FIRST, '1366x650', '1280x720', '1024x768', '960x560', '1920x1080', '360x740', '844x390', '768x1024', '320x640']
const ABREAST = 4
const AT_ONCE = 50 // moments with one page, so that none is waited for at the end
const SLACK = 2

const args = process.argv.slice(2)
const keys = args.includes('--keys')
const motion = args.includes('--motion')
const wanted = args.filter((arg) => !arg.startsWith('--')).join(' ').toLowerCase()
const sizes = process.env.TABLE_SIZES?.split(',') ?? SIZES
const pictures = process.env.TABLE_PICTURES ?? (process.env.SMOKE_PICTURES && join(process.env.SMOKE_PICTURES, 'table'))
if (pictures) mkdirSync(pictures, { recursive: true })

const work = workFolder('tgw-table-')
let server
let browser
const wrong = []
const left = sizes.map((size) => [size, 0])

async function pageOf(size) {
  const [width, height] = size.split('x').map(Number)
  const context = await browser.newContext({ viewport: { width, height }, reducedMotion: 'reduce', hasTouch: width < 960 })
  return context.newPage()
}

/** Where the drawing has each thing, for those that stand on both. */
async function held(moment, size, page) {
  const name = moment.drawing?.[size]
  if (!name) return []
  const [drawn, made] = [drawnIn(name), await page.evaluate(boxes)]
  const both = Object.keys(drawn).filter((each) => !moment.apart?.[each] && !moment.apart?.[`${each} ${size}`])
  return both.flatMap((each) => {
    if (!made[each]) return [`${each} is drawn in ${name} and is not there`]
    const off = drawn[each].map((n, i) => Math.abs(n - made[each][i]))
    return Math.max(...off) > SLACK ? [`${each} stands at ${made[each]}, and at ${drawn[each]} in ${name}`] : []
  })
}

async function look(size, from) {
  const page = await pageOf(size)
  const problems = []
  page.on('pageerror', (error) => problems.push(error.message))
  page.on('console', (message) => { if (message.type() === 'error' && !/Failed to load resource/.test(message.text())) problems.push(message.text().slice(0, 300)) })
  await page.goto(server.resolvedUrls.local[0])
  await page.waitForFunction(() => window.moments)
  const moments = (await page.evaluate(() => window.moments)).filter(({ name, at }) => name.toLowerCase().includes(wanted) && (!at || at.includes(size)))
  if (from === 0) left.push(...Array.from({ length: Math.ceil(moments.length / AT_ONCE) - 1 }, (_, i) => [size, i + 1]))
  const part = moments.slice(from * AT_ONCE, (from + 1) * AT_ONCE)
  for (const moment of part) {
    await page.evaluate((name) => window.show(name), moment.name)
    await page.evaluate(() => document.fonts.ready.then(() => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)))))
    const found = [...await page.evaluate(wrongs), ...await page.evaluate(faults, { thumb: THUMB, mark: MARK }), ...await held(moment, size, page), ...problems.splice(0)]
    const file = `${moment.name}-${size}`.replace(/[^\w]+/g, '-')
    if (pictures) await page.screenshot({ path: join(pictures, `${file}.png`) })
    if (keys) {
      const { order, faults: lost } = await goThrough(page, moment.pressed)
      found.push(...lost)
      if (pictures) writeFileSync(join(pictures, `${file}.txt`), `${order.join('\n')}\n`)
    }
    wrong.push(...found.map((fault) => ({ first: FIRST.includes(size), size, words: `${moment.name}, ${size}: ${fault}` })))
  }
  await page.context().close()
  return part.length
}

try {
  const root = join(frontend, 'tools/table')
  const outDir = join(work.path, 'page')
  await build({ root, configFile: false, publicDir: join(frontend, 'public'), plugins: [world()], logLevel: 'warn', build: { outDir, emptyOutDir: true, assetsInlineLimit: 0, chunkSizeWarningLimit: 4000 } })
  server = await preview({ root, configFile: false, publicDir: false, build: { outDir }, preview: { host: '127.0.0.1', port: 0 } })
  browser = await chromium.launch()
  const counts = []
  if (!motion) await Promise.all(Array.from({ length: ABREAST }, async () => { while (left.length) counts.push(await look(...left.shift())) }))
  const drawn = counts.reduce((sum, count) => sum + count, 0)
  if (!drawn && !motion) throw new Error(`No moment has “${wanted}” in its name`)
  const moves = motion || (!wanted && !process.env.TABLE_SIZES) ? await lookAtMotions(browser, server.resolvedUrls.local[0], { wanted, pictures }) : []
  wrong.push(...moves.map((words) => ({ first: true, words })))
  for (const { words } of wrong.sort((a, b) => b.first - a.first || a.words.localeCompare(b.words))) console.error(words)
  console.log(wrong.length ? `${wrong.length} faults in ${drawn} pictures, ${wrong.filter(({ first }) => first).length} of them at the sizes that come first` : `All ${drawn} pictures are as they should be`)
  if (wrong.length) process.exitCode = 1
} finally {
  await browser?.close()
  await server?.close()
  work.remove()
}
