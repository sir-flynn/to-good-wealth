import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, expect, it } from 'vitest'
import { total } from './downloads.mjs'

const SITE = 'http://localhost:1234'
let folder
beforeAll(() => {
  folder = mkdtempSync(join(tmpdir(), 'tgw-downloads-'))
  writeFileSync(join(folder, 'index.html'), 'a'.repeat(5000))
  writeFileSync(join(folder, 'stone.webp'), 'a'.repeat(5000))
})
afterAll(() => rmSync(folder, { recursive: true, force: true }))

it('weighs words and code as they are sent, squeezed, and pictures as they are', () => {
  expect(total(folder, [`${SITE}/stone.webp`])).toEqual({ files: 1, bytes: 5000 })
  expect(total(folder, [`${SITE}/`]).bytes).toBeLessThan(100)
})

it('counts a file once, however often and under whatever address the page is asked for', () => {
  const once = total(folder, [`${SITE}/`])
  expect(total(folder, [`${SITE}/`, `${SITE}/play/ABCDE`, `${SITE}/index.html?again`])).toEqual(once)
})
