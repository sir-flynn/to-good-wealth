// Paints the stone, timber and globe pictures in a browser and saves them for the game: npm run textures
import { writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { chromium } from 'playwright'
import { createServer } from 'vite'

const PATIENCE = 180_000 // the finest pictures take a while
const root = fileURLToPath(new URL('../..', import.meta.url))
const server = await createServer({ root, server: { port: 0 } })
await server.listen()
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(`${server.resolvedUrls.local[0]}tools/textures/index.html`, { timeout: PATIENCE })
  await page.waitForFunction(() => window.pictures, null, { timeout: PATIENCE })
  for (const [name, address] of Object.entries(await page.evaluate(() => window.pictures))) {
    const data = Buffer.from(address.split(',')[1], 'base64')
    await writeFile(`${root}/src/scene/textures/${name}.webp`, data)
    console.log(`${name}.webp ${Math.round(data.length / 1024)} KB`)
  }
} finally {
  await browser.close()
  await server.close()
}
