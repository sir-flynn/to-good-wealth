// Describes two thousand towns in Node and in every browser engine, and fails unless they are all the same: npm run towns:engines
// Everybody at a table works out every town for themselves, so a difference would show one player a street that another has not got.
// It needs "npx playwright install chromium-headless-shell firefox webkit" once. Name engines to try only those.
import assert from 'node:assert/strict'
import { join } from 'node:path'
import * as playwright from 'playwright'
import { build } from 'vite'
import { frontend } from '../serve.mjs'

const TOWNS = 2000
const engines = process.argv.length > 2 ? process.argv.slice(2) : ['chromium', 'firefox', 'webkit']

const [{ output: [{ code }] }] = await build({
  configFile: false, logLevel: 'warn', build: { write: false, minify: false, lib: { entry: join(frontend, 'src/scene/town/fixtures.ts'), name: 'towns', formats: ['iife'] } },
})
const inNode = new Function(`${code};return towns.manyTowns(${TOWNS})`)()
console.log(`Node: ${inNode}`)
for (const engine of engines) {
  const browser = await playwright[engine].launch()
  try {
    const page = await browser.newPage()
    const told = await page.evaluate(`(() => {${code};return towns.manyTowns(${TOWNS})})()`)
    console.log(`${engine} ${browser.version()}: ${told}`)
    assert.equal(told, inNode, `${engine} describes other towns than Node does`)
  } finally {
    await browser.close()
  }
}
console.log(`All of them describe the same ${TOWNS} towns.`)
