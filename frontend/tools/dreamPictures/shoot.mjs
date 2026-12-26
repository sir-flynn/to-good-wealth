// Draws public/dreams/<id>.webp for every dream, or for the ids given. See the README for how to run it.
import { mkdtempSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import dreams from '../../../backend/internal/game/content/dreams.json' with { type: 'json' }

const frontend = fileURLToPath(new URL('../..', import.meta.url))
const wanted = process.argv.length > 2 ? process.argv.slice(2) : dreams.map(({ id }) => id)

// a cache of its own, so that a development server already running is left alone
const server = await createServer({ root: frontend, cacheDir: mkdtempSync(path.join(tmpdir(), 'dream-pictures-')), server: { port: 0, hmr: false } })
await server.listen()
const browser = await chromium.launch({ args: ['--use-angle=gl-egl', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage()
  page.on('pageerror', (error) => console.error(error.message))
  await page.goto(new URL('tools/dreamPictures/index.html', server.resolvedUrls.local[0]).href)
  await page.waitForFunction(() => window.picture)
  for (const id of wanted) {
    const [, data] = (await page.evaluate((dreamId) => window.picture(dreamId), id)).split(',')
    const picture = Buffer.from(data, 'base64')
    writeFileSync(path.join(frontend, 'public/dreams', `${id}.webp`), picture)
    console.log(id, picture.length)
  }
} finally {
  await browser.close()
  await server.close()
}
