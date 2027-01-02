// Writes public/licences.txt, the notices of every package that ends up on the site: node tools/licences.mjs
// With --check it only says whether the file is out of date, which npm run smoke does.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { build } from 'vite'
import { readLock } from './world/check.mjs'
import { mapNotices } from './world/notices.mjs'

const root = fileURLToPath(new URL('..', import.meta.url))
const file = join(root, 'public/licences.txt')
const MODULES = 'node_modules/'
const DRAWN_FROM = ['world-atlas'] // not shipped itself, but the world on the board is painted from it
const RULE = '='.repeat(80)

const INTRO = `To Good Wealth is made with the work of other people. These are the fonts and libraries that come with the site, and
their licences. The world map on the board is drawn from world-atlas, whose shapes come from Natural Earth, which is in
the public domain.

Gleneagles as the game draws it was measured from a public survey. Contains Scottish Public Sector LiDAR data, Crown copyright,
licensed under the Open Government Licence v3.0: https://www.nationalarchives.gov.uk/doc/open-government-licence/version/3/`

/** The packages a real build puts in its files, including those that only the workers use. What is left out of them is left out here. */
async function shipped() {
  const names = new Set(DRAWN_FROM)
  const collect = () => ({
    name: 'collect-packages',
    generateBundle(_, bundle) {
      for (const { modules = {} } of Object.values(bundle)) {
        for (const [id, { renderedLength }] of Object.entries(modules)) {
          if (!id.includes(MODULES) || (renderedLength === 0 && !id.endsWith('.css'))) continue
          const [scope, name] = id.split(MODULES).at(-1).split('/')
          names.add(scope.startsWith('@') ? `${scope}/${name}` : scope)
        }
      }
    },
  })
  await build({ root, logLevel: 'warn', build: { write: false }, plugins: [collect()], worker: { format: 'es', plugins: () => [collect()] } })
  if (names.has('vitest')) throw new Error('A test file has got into the site. Leave it out of whichever import.meta.glob picked it up.')
  return [...names].sort()
}

/** Versions are left out, so that an update changes this file only when it changes a licence. */
function notice(name) {
  const folder = join(root, MODULES, name)
  const { license: named, author, homepage } = JSON.parse(readFileSync(join(folder, 'package.json'), 'utf8'))
  const written = readdirSync(folder).find((entry) => /^licen[cs]e/i.test(entry))
  const license = named ?? (written && readFileSync(join(folder, written), 'utf8').match(/^\s*(?:The )?(.+?) Licen[cs]e/)?.[1]) // as webgl-constants has it
  if (!license) throw new Error(`Nobody knows what licence ${name} is on. Find out before it goes on the site.`)
  const by = typeof author === 'string' ? author : author?.name
  const text = written
    ? readFileSync(join(folder, written), 'utf8').replaceAll('\r\n', '\n').trim()
    : `This package comes without a licence file. It names its licence as ${license}${by ? ` and its author as ${by}` : ''}.`
  return [RULE, `${name} (${license})`, ...(homepage ? [homepage] : []), RULE, '', text].join('\n')
}

const text = `${[INTRO, ...mapNotices(readLock()), ...(await shipped()).map(notice)].join('\n\n')}\n`
if (!process.argv.includes('--check')) writeFileSync(file, text)
else if (!existsSync(file) || readFileSync(file, 'utf8') !== text) {
  console.error('public/licences.txt is out of date. Run node tools/licences.mjs.')
  process.exitCode = 1
}
