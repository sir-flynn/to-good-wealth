import { BasicShadowMap, PCFShadowMap, type WebGLRenderer } from 'three'
import { expect, it } from 'vitest'
import { PRESETS } from '../settings/quality'
import { shadowsMatch } from './shadowType'

const canvas = (enabled: boolean, type: number) => ({ shadowMap: { enabled, type } }) as Pick<WebGLRenderer, 'shadowMap'>

it('waits for the canvas to change to the shadows of a new level', () => {
  expect(shadowsMatch(canvas(true, PCFShadowMap), PRESETS.high)).toBe(true)
  expect(shadowsMatch(canvas(true, PCFShadowMap), PRESETS.ultra)).toBe(false)
  expect(shadowsMatch(canvas(true, BasicShadowMap), PRESETS.ultra)).toBe(true)
  expect(shadowsMatch(canvas(true, BasicShadowMap), PRESETS.high)).toBe(false)
  expect(shadowsMatch(canvas(true, PCFShadowMap), PRESETS.low)).toBe(false)
  expect(shadowsMatch(canvas(false, BasicShadowMap), PRESETS.low)).toBe(true)
})
