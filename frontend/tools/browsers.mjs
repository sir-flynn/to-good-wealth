// The browsers a game is tried in. Firefox and WebKit, the engine of Safari, are fetched once with "npx playwright install firefox webkit".
import assert from 'node:assert/strict'
import * as playwright from 'playwright'

const ENGINES = {
  // Drawn without a graphics card, as in CI, unless told which one to use: SMOKE_ANGLE=d3d11 on Windows, or metal on a Mac.
  chromium: () => ({ args: [`--use-angle=${process.env.SMOKE_ANGLE ?? 'swiftshader'}`, '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] }),
  // Without a graphics card it turns WebGL off, unless told to draw on the processor. On Linux it also needs a screen for that, real or not:
  // SMOKE_WINDOW=1 opens a window, and xvfb-run is a screen that nobody sees.
  firefox: () => ({ headless: process.env.SMOKE_WINDOW !== '1', firefoxUserPrefs: { 'webgl.force-enabled': true } }),
  webkit: () => ({}),
}

/** The browser named by SMOKE_BROWSER, or Chromium. */
export const chosenBrowser = () => {
  const name = process.env.SMOKE_BROWSER || 'chromium'
  assert(Object.hasOwn(ENGINES, name), `SMOKE_BROWSER is ${name}, and must be one of ${Object.keys(ENGINES).join(', ')}`)
  return name
}

export const launch = (name) => playwright[name].launch(ENGINES[name]())
