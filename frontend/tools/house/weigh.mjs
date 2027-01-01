// What the house costs in a real game: node tools/house/weigh.mjs <built page> [another]
//   --levels low,...   which levels; all four unless told
// For each level: triangles and draw calls from the usual seat, bytes fetched, when the board is there and when its rooms are, and the longest
// time anything took to hand to the graphics card. Drawn without a graphics card, so it says nothing about the time a picture takes.
import { parseArgs } from 'node:util'
import { chromium } from 'playwright'
import { total } from '../measure/downloads.mjs'
import { watchDrawing } from '../measure/watchDrawing.mjs'
import { NAMES } from '../names.mjs'
import { sleep, startServer, until, workFolder } from '../serve.mjs'

const { values, positionals: pages } = parseArgs({ allowPositionals: true, options: { levels: { type: 'string', default: 'low,medium,high,ultra' } } })
const VIEW = { width: 1024, height: 600 }

/** Notes when the rooms come from their worker, and how long each part takes to hand over. */
function watchPauses() {
  window.pauses = { arrived: [] }
  const work = window.Worker
  window.Worker = class extends work {
    constructor(...args) {
      super(...args)
      this.addEventListener('message', ({ data }) => { if (data?.made?.inside !== undefined) window.pauses.arrived.push(performance.now()) })
    }
  }
  const upload = WebGL2RenderingContext.prototype.bufferData
  window.pauses.uploads = []
  WebGL2RenderingContext.prototype.bufferData = function (...args) {
    const from = performance.now()
    upload.apply(this, args)
    window.pauses.uploads.push(performance.now() - from)
  }
}

const drawn = async (page) => {
  await page.evaluate(() => { window.drawing.pictures.length = 0 })
  await until(() => page.evaluate(() => window.drawing.pictures.length >= 3), 'three pictures', 60_000)
  return page.evaluate(() => window.drawing.pictures.at(-1))
}

const work = workFolder('house-weigh-')
try {
  const weighed = await Promise.allSettled(pages.map(async (built) => {
    const { url, stop } = await startServer({ page: built, work: work.path })
    try {
      for (const level of values.levels.split(',')) {
        const browser = await chromium.launch({ executablePath: process.env.HOUSE_BROWSER, args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
        try {
          const page = await browser.newPage({ viewport: VIEW })
          page.setDefaultTimeout(60_000)
          const fetched = []
          page.on('requestfinished', (request) => { if (request.url().startsWith(url)) fetched.push(request.url()) })
          await page.addInitScript(watchDrawing)
          await page.addInitScript(watchPauses)
          await page.addInitScript((quality) => localStorage.setItem('tgw-settings', JSON.stringify({ state: { quality, muted: true, sky: 'dusk', weather: false, reducedMotion: true }, version: 0 })), level)
          await page.goto(url)
          await page.waitForFunction(() => window.drawing.first)
          const first = await page.evaluate(() => window.drawing.first)
          await page.getByLabel('Your name').fill('Ada')
          await page.getByRole('button', { name: 'Create a game' }).click()
          await page.getByRole('button', { name: NAMES.addBot }).click()
          await page.getByRole('button', { name: 'Start the game' }).click()
          await page.getByRole('region', { name: /move$/ }).waitFor()
          await sleep(6000)
          const seat = await drawn(page)
          const { arrived, uploads } = await page.evaluate(() => window.pauses)
          const bytes = total(built, fetched)
          console.log(`${built} ${level}: ${Math.round(seat.triangles).toLocaleString('en-GB')} triangles in ${seat.calls} calls, ${Math.round(bytes.bytes / 1024)} KB in ${bytes.files}; first picture ${Math.round(first)} ms, rooms at ${arrived.map(Math.round).join()} ms, slowest upload ${Math.max(...uploads).toFixed(1)} ms`)
        } finally {
          await browser.close()
        }
      }
    } finally {
      await stop()
    }
  }))
  const failed = weighed.find(({ status }) => status === 'rejected') // only now has every server ended
  if (failed) throw failed.reason
} finally {
  work.remove()
}
