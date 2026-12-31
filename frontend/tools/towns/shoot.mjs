// Takes pictures of towns in a real browser with the real light, to be judged by eye:
//   node tools/towns/shoot.mjs <list.json> <folder> [--board <module>]
// The list is an array of { stand, level, looks: [{ name, view, size, time }] }; see Job and View in stage/page.ts. Each is finished as the game
// finishes its pictures on that level, or on High if none is given. With `time`, a number of frames,
// it also says how long the graphics card takes without the towns and what they add. --board names a module that exports
// raiseBoard(), to see the towns from a player's seat with the board in front of them. If it takes anything from outside its own folder,
// name those folders in TOWNS_ALLOW, parted as in PATH.
import { mkdirSync, readFileSync, realpathSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { frontend, workFolder } from '../serve.mjs'

const [list, folder, , board] = process.argv.slice(2)
const jobs = JSON.parse(readFileSync(list, 'utf8'))
mkdirSync(folder, { recursive: true })
const work = workFolder('towns-')
const beside = { name: 'board', resolveId: (id) => (id === 'virtual:board' ? '\0board' : null), load: (id) => (id === '\0board' ? board ? `export { raiseBoard } from ${JSON.stringify(board)}` : 'import { Group } from "three"\nexport const raiseBoard = async () => new Group()' : null) }
// only what a picture is made of may be asked for: never the rest of the disk
const allow = [frontend, work.path, realpathSync(path.join(frontend, 'node_modules')), ...(board ? [path.dirname(path.resolve(board)), ...(process.env.TOWNS_ALLOW ?? '').split(path.delimiter).filter(Boolean)] : [])]
const server = await createServer({
  root: frontend, configFile: false, logLevel: 'warn', cacheDir: path.join(work.path, 'cache'), plugins: [beside], server: { host: '127.0.0.1', port: 0, hmr: false, fs: { allow } },
  resolve: { alias: { '@game': path.join(frontend, 'src') }, dedupe: ['three'] }, optimizeDeps: { entries: ['tools/towns/stage/index.html'] },
})
await server.listen()
const { TOWNS_ANGLE: angle = process.platform === 'win32' ? 'd3d11' : 'gl-egl' } = process.env
const browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-gpu', '--ignore-gpu-blocklist'] })
try {
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } })
  page.setDefaultTimeout(180_000)
  page.on('pageerror', (error) => console.error(error.message))
  page.on('console', (message) => { if (['error', 'warning'].includes(message.type())) console.error(message.text().slice(0, 1500)) })
  let shown
  for (const { stand, looks, level = 'high' } of jobs) {
    if (level !== shown) {
      await page.goto(new URL(`tools/towns/stage/index.html?level=${level}`, server.resolvedUrls.local[0]).href)
      await page.waitForFunction(() => window.ready)
      shown = level
    }
    console.log(JSON.stringify(await page.evaluate((job) => window.stand(job), stand)))
    for (const { name, view, size = [1440, 900], time } of looks) {
      await page.setViewportSize({ width: size[0], height: size[1] })
      const wrong = await page.evaluate(([to, w, h]) => window.look(to, w, h), [view, ...size])
      if (wrong) console.error(name, 'the graphics card complained:', wrong)
      writeFileSync(path.join(folder, `${name}.jpg`), await page.screenshot({ type: 'jpeg', quality: 90 }))
      console.log(name, time ? JSON.stringify(await page.evaluate((frames) => window.time(frames), time)) : '')
    }
  }
} finally {
  await browser.close()
  await server.close()
  work.remove()
}
