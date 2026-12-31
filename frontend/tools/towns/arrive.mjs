// Takes pictures of things happening in a town, to be judged by eye: node tools/towns/arrive.mjs <list.json> <folder>
// The list is an array of { story, looks: [{ name, seconds, look, size }] }; see Story and Look in arrival/page.ts. The seconds of one story must
// rise. TOWNS_ANGLE names how the browser draws: swiftshader does without a graphics card. TOWNS_CHROMIUM names a browser that is
// already here, in place of Playwright's own.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { frontend, workFolder } from '../serve.mjs'

const [list, folder] = process.argv.slice(2)
const stories = JSON.parse(readFileSync(list, 'utf8'))
mkdirSync(folder, { recursive: true })
const work = workFolder('arrive-')
const server = await createServer({
  root: frontend, configFile: false, logLevel: 'warn', cacheDir: path.join(work.path, 'cache'),
  server: { host: '127.0.0.1', port: 0, hmr: false, fs: { allow: [frontend, work.path, realpathSync(path.join(frontend, 'node_modules')), path.join(frontend, '../backend/internal/game/content')] } },
  resolve: { dedupe: ['three'] }, optimizeDeps: { entries: ['tools/towns/arrival/index.html'] },
})
await server.listen()
const { TOWNS_ANGLE: angle = process.platform === 'win32' ? 'd3d11' : 'gl-egl', TOWNS_CHROMIUM: executablePath } = process.env
const browser = await chromium.launch({ executablePath, args: [`--use-angle=${angle}`, ...(angle === 'swiftshader' ? ['--enable-unsafe-swiftshader'] : ['--enable-gpu', '--ignore-gpu-blocklist'])] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(180_000)
  page.on('pageerror', (error) => console.error(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) console.error(message.text().slice(0, 1500)) })
  await page.goto(new URL('tools/towns/arrival/index.html', server.resolvedUrls.local[0]).href)
  await page.waitForFunction(() => window.ready)
  for (const { story, looks } of stories) {
    console.log(JSON.stringify(await page.evaluate((told) => window.tell(told), story)))
    for (const { name, seconds, look, size = [960, 600] } of looks) {
      await page.setViewportSize({ width: size[0], height: size[1] })
      const wrong = await page.evaluate(([at, to, w, h]) => window.at(at, to, w, h), [seconds, look, ...size])
      if (wrong) console.error(name, 'the graphics card complained:', wrong)
      writeFileSync(path.join(folder, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 90 }))
      console.log(name)
    }
  }
} finally {
  await browser.close()
  await server.close()
  work.remove()
}
