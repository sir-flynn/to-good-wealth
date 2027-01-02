// scripts/import_places.py leaves out what is on the private list. The list and the map are made up.
import { spawnSync } from 'node:child_process'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterAll, expect, it } from 'vitest'

const SCRIPT = fileURLToPath(new URL('../../../scripts/import_places.py', import.meta.url))
let said = '' // beside the places
const work = mkdtempSync(join(tmpdir(), 'tgw-import-'))
afterAll(() => rmSync(work, { recursive: true, force: true }))

const [list, map] = [join(work, 'names.txt'), join(work, 'map.kml')]
const mark = (name) => `<Placemark><name>${name}</name><Point><coordinates>-133.5,-41.25,0</coordinates></Point></Placemark>`
function left(names, lines) {
  // not written as a map is, so that this file is not a find itself
  writeFileSync(map, `<${'kml'} xmlns="http://www.opengis.net/kml/2.2"><Folder><name>Bars</name>${names.map(mark).join('')}</Folder></kml>`)
  writeFileSync(list, lines)
  const { status, stdout, stderr } = spawnSync('python3', [SCRIPT, '--exclude', list, map], { encoding: 'utf8', env: { ...process.env, PYTHONIOENCODING: 'utf-8' } })
  said = stderr
  return status ? stderr : JSON.parse(stdout).filter(({ category }) => category === 'bar').map(({ name }) => name)
}
// some computers that the game is built on have no Python, and GitHub's have
const without = !process.env.CI && spawnSync('python3', ['--version']).status !== 0

it.skipIf(without)('leaves out each name on the private list, with or without where it is', () => {
  const names = ['Old Mossgrove', 'Château Quillfeather', 'The Gull, Upper Deck', 'No. 5, 12', 'Dunroamin', 'Saltmarsh', 'The Inn', 'mill-house']
  const lines = ['Old Mossgrove', '', 'Château Quillfeather, -41.25, -133.5', '  The Gull, Upper Deck,1,2  ', 'No. 5, 12', 'Dunroamin , 1.5 , 2.5', 'Saltmarsh,-41.25,-133.5', 'Allowed: mill-house', 'allowed: The Inn', '']
  for (const end of ['\n', '\r\n']) for (const start of ['', '\ufeff']) expect(left(names, start + lines.join(end))).toEqual(['The Inn', 'mill-house'])
})

it.skipIf(without)('finds a part of a name, however it is written', () => {
  expect(left(['Old Mossgrove', 'Château Quillfeather', 'The Inn'], 'mossgrove\nchateau-quillfeather\n')).toEqual(['The Inn'])
  expect(left(['The Inn'], '...\n')).toContain('Line 1 of the private list has no name')
  expect(left(['The Inn'], 'allowed: The Inn\n')).toContain('The private list has no name in it')
})

it.skipIf(without)('says which line is the name of nothing on the map, and not what it says', () => {
  expect(left(['Dunroamin', 'The Inn'], 'Dunroamin\n\nDunromin, 1.5, 2.5\n')).toEqual(['The Inn'])
  expect(said).toContain('the name on line 3 of the private list')
  expect(said).not.toMatch(/dunro/i)
  left(['Dunroamin'], 'Dunroamin\n')
  expect(said).toBe('')
})

it.skipIf(without)('stops at a position that it cannot read, as the name would be looked for with it, and says only which line', () => {
  for (const wrong of ['1.5 -2.5', '1.5, -2.5 W', '1.5, -2.5, 9', '1,5; -2,5', '1.5', '91.5, 2.5', '1.5.5, 2.5']) {
    const said = left(['Dunroamin'], `The Inn\n\nDunroamin, ${wrong}\n`)
    expect(said, wrong).toContain('Line 3 of the private list has a position that cannot be read')
    expect(said, wrong).not.toMatch(/Dunroamin|\d\.\d|Traceback/)
  }
})
