// The words that go with the maps: in each archive, and in what the site says of other people's work.
import { open } from '../../src/world/maps/pack.ts'
import { APPROVED } from './sources.mjs'

export const LICENCES = 'LICENCES.txt'
export const EXTRACT = '-openstreetmap.json'
export const NO_BACKING = 'None of these organisations has approved or sponsors this game.'
const HOW_TO_READ = 'https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md'

/** Files for whoever opens an archive, and not for the page. They are checked by size and hash alone, so no map may pass as one. */
export function isNotice({ name, kind }) {
  if (kind === undefined) return false
  if (kind !== 'notice') throw new Error(`"${name}" is of an unknown kind, "${kind}"`)
  if (!/^[A-Za-z0-9-]+\.(txt|json)$/.test(name)) throw new Error(`"${name}" cannot be a notice`)
  return true
}

export const onlyInvented = (files) => files.every(({ sources }) => sources.every((id) => id === 'invented'))
const isExtract = (file) => isNotice(file) && file.name.endsWith(EXTRACT)

/** What an archive must hold before it may have an address. */
export function checkNotices(name, files) {
  if (onlyInvented(files)) return
  if (!files.some((file) => isNotice(file) && file.name === LICENCES)) throw new Error(`"${name}" cannot be published without ${LICENCES}`)
  if (files.some(({ sources }) => sources.includes('openstreetmap')) && !files.some(isExtract)) throw new Error(`"${name}" cannot be published without the OpenStreetMap data behind it`)
}

const credits = (ids, sources) => [...ids].sort().map((id) => {
  const { title, licence, terms, address, wording } = sources[id]
  return `${title}\n${wording}\n${licence}: ${terms}\n${address}`
})
const used = (files) => new Set(files.flatMap(({ sources }) => sources))

/** Which files, and which layers of them, may be had under OpenStreetMap's licence. */
function shared(files) {
  return files.flatMap((file) => {
    if (isExtract(file)) return [`${file.name}: all of it. It is the whole extract that the maps and places were made from.`]
    if (isNotice(file)) return []
    const { told } = open(file.bytes)
    if (told.kind !== 'site' || !told.licence) return []
    return [`${file.name}: its layers ${told.licence.layers.map((layer) => `"${layer}"`).join(' and ')}. The other credits of a layer stay with it.`]
  })
}

/** LICENCES.txt, for an archive of these files. */
export function licencesFile(files) {
  const { licence, terms } = APPROVED.openstreetmap
  const under = shared(files)
  const text = [
    'The maps in this archive were made for the game To Good Wealth from other people\'s work. Pictures and heights were cropped, resampled\nand recoloured. Each source has a licence of its own, and asks for these words.',
    ...credits(used(files), APPROVED),
    ...(under.length ? [`You may have these, change them and pass them on under the ${licence}, ${terms}:\n\n${under.map((line) => `- ${line}`).join('\n')}`] : []),
    NO_BACKING,
    `No key or lock is used on any file. How to read them: ${HOW_TO_READ}`,
  ].join('\n\n')
  return { name: LICENCES, kind: 'notice', bytes: Buffer.from(`${text}\n`), sources: [...used(files)] }
}

// What public/licences.txt says of the maps on the site: nothing while no archive is published, and then every source they were made from.
export function mapNotices({ archives, sources }) {
  const published = archives.filter(({ address }) => address)
  const files = published.flatMap((archive) => archive.files)
  if (!files.length) return []
  const extracts = published.filter((archive) => archive.files.some(isExtract)).map(({ address }) => address)
  return [[
    'The maps of real places come from these.', ...credits(used(files), sources),
    ...(extracts.length ? [`The OpenStreetMap data behind them is in ${extracts.join(' and ')}`] : []), NO_BACKING,
  ].join('\n\n')]
}
