import { mkdirSync, mkdtempSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { afterEach, beforeEach, expect, it } from 'vitest'
import { amiss, tripped } from './tripwire.mjs'

let root
beforeEach(() => { root = mkdtempSync(join(tmpdir(), 'tgw-folders-')) })
afterEach(() => rmSync(root, { recursive: true, force: true }))
const put = (name, text) => {
  const path = join(root, 'src/world/places/built', name)
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, text)
}

it('lets by what builds a place, whatever it calls its parts', () => {
  put('isle/making.ts', `import { Color } from 'three'
import type { Made } from '../kind'
import { arc } from '../../kit/building/Kit'
// a window by the door, and a process of its own: fetch, eval, document
/** What a worker wants. */
export const made = { window: '#fff', tell: (k: Made) => k, colour: new Color('red'), name: 'window', pane: (light: { window: string }) => light.window, way: arc }
class Row { constructor(readonly process: number) {} }
`)
  put('isle/more/walls.ts', "import { made } from '../making'\nexport const two = made")
  expect(tripped(root)).toEqual(['src/world/places/built/isle/making.ts: uses process']) // not even as a name, so that nobody has to ask which one is meant
})

it.each([
  ["import { readFileSync } from 'node:fs'", 'imports "node:fs"'], ["import x from 'three/examples/jsm/x.js'", 'imports "three/examples/jsm/x.js"'], ["export * from '../../../../net/store'", 'imports "../../../../net/store"'],
  ["import '/etc/x'", 'imports "/etc/x"'], ["import x from './house?url'", 'imports "./house?url"'], ["import x from 'https://example.com/x.js'", 'imports "https://example.com/x.js"'],
  ["const x = await import('./x')", 'uses import('], ["type X = import('three').Color", 'uses import('], ["const x = import.meta.glob('/**')", 'uses import.meta'], ["import fs = require('fs')", 'uses require'],
  ["fetch('x')", 'uses fetch'], ["new WebSocket('x')", 'uses WebSocket'], ['new Worker(x)', 'uses Worker'], ["eval('1')", 'uses eval'], ["new Function('x')()", 'uses Function'], ['globalThis.x', 'uses globalThis'],
  ['window.open()', 'uses window'], ['const at = { window }', 'uses window'], ['document.title', 'uses document'], ['process.env', 'uses process'], ['localStorage.x', 'uses localStorage'], ['sessionStorage.x', 'uses sessionStorage'],
  ["/'/; fetch(x); /'/", 'uses fetch'], ['const a = `${eval(x)}`', 'uses eval'], ['f\\u0065tch(x)', 'uses fetch'], ["[].map.constructor('x')()", 'uses constructor'], ["[].map['constructor']('x')", 'uses constructor'],
  ["import { FileLoader } from 'three'", 'uses FileLoader'], ["import * as T from 'three'\nnew T.ImageLoader()", 'uses ImageLoader'], ['const = ', 'cannot be read'],
])('refuses %s', (text, why) => {
  put('isle/shown.ts', text)
  expect(tripped(root)).toEqual([`src/world/places/built/isle/shown.ts: ${why}`])
})

it('refuses files of any other kind, and links', () => {
  put('isle/shown.ts', 'export {}')
  put('isle/map.json', '{}')
  put('isle/run.mjs', '')
  put('isle/more/shape.tsx', '')
  symlinkSync(join(root, 'elsewhere'), join(root, 'src/world/places/built/isle/away.ts'))
  symlinkSync(tmpdir(), join(root, 'src/world/places/built/other'))
  expect(tripped(root).sort()).toEqual(['isle/away.ts: a link', 'isle/map.json: not a .ts file', 'isle/more/shape.tsx: not a .ts file', 'isle/run.mjs: not a .ts file', 'other: a link'].map((each) => `src/world/places/built/${each}`))
})

it('says nothing where no place has been built, and finds nothing amiss in ours', () => {
  expect(tripped(root)).toEqual([])
  expect(tripped()).toEqual([])
  expect(amiss("import { x } from './x'", () => true)).toEqual([])
})
