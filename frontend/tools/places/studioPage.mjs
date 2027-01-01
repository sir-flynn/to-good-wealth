import { join, resolve } from 'node:path'
import { chromium } from 'playwright'
import { createServer } from 'vite'
import { frontend } from '../serve.mjs'
import { world } from '../world/plugin.mjs'

/** What a browser says of its own way of drawing, and not of the place. Without a card it has no way to prepare shaders beside its other work. */
const USUAL = /GPU stall|GL Driver Message|KHR_parallel_shader_compile/

/** The page that draws places built by hand, in a browser of its own. `work` is a folder for what it needs meanwhile, and `maps` one with true maps, if any. */
export async function openStudio({ work, maps, only, patience }) {
  const { SMOKE_ANGLE: angle = 'swiftshader' } = process.env
  const server = await createServer({
    root: join(frontend, 'tools/places'), configFile: false, logLevel: 'error', cacheDir: join(work, 'vite'),
    plugins: [world({ folder: maps ? resolve(maps) : join(work, 'no-maps'), only })], worker: { format: 'es' },
    optimizeDeps: { include: ['three', 'three/examples/jsm/utils/BufferGeometryUtils.js'], entries: ['studio.html', '../../src/world/places/load/placeWorker.ts'] },
    server: { host: '127.0.0.1', hmr: false, watch: null, fs: { allow: [frontend, join(frontend, '../backend/internal/game/content')] } },
  })
  let browser
  const close = async () => {
    await browser?.close()
    await server.close()
  }
  try {
    await server.listen()
    browser = await chromium.launch({ args: [`--use-angle=${angle}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  } catch (error) {
    await close()
    throw error
  }
  return {
    close,
    /** A page with nothing open. Whatever the browser or the card complains of is added to `problems`. */
    async tab(problems) {
      const tab = await browser.newPage()
      tab.setDefaultTimeout(patience)
      tab.on('pageerror', (error) => problems.push(error.message))
      tab.on('console', (message) => { if (['error', 'warning'].includes(message.type()) && !USUAL.test(message.text())) problems.push(message.text().slice(0, 1200)) })
      await tab.goto(`http://127.0.0.1:${server.httpServer.address().port}/studio.html`)
      await tab.waitForFunction(() => window.studio)
      return tab
    },
  }
}
