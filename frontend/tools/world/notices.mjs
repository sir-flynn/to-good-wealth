// The words that go with the maps: in each archive, and in what the site says of other people's work.
import { NO_BACKING } from '../../src/world/credits/words.ts'
import { open } from '../../src/world/maps/pack.ts'
import { APPROVED } from './sources.mjs'

export const LICENCES = 'LICENCES.txt'
export const EXTRACT = '-openstreetmap.json'
/** What the licence of OpenStreetMap is for, where a layer holds other people's work as well. */
export const BESIDE = 'The database in each of these layers is offered under that licence. Material in it from ESA WorldCover and the High Resolution Canopy Height Maps also stays under CC BY 4.0, and material from Open Government Licence sources also stays under that licence. Keep their credits. CC BY 4.0 does not allow a technical lock on its material.'
/** The pictures were drawn with it too, and have no description of their own that could say so. */
export const NEAREST = 'The nearest pictures, and the heights in the same files, contain information from OpenStreetMap, which is made available under the Open Database Licence. The data behind them is in the files ending in -openstreetmap.json.'
const HOW_TO_READ = 'https://github.com/sir-flynn/to-good-wealth/blob/main/LICENSE-MAPS.md'

/** Files for whoever opens an archive, and not for the page: LICENCES.txt and the data from OpenStreetMap, and nothing else may pass as one. */
export function isNotice({ name, kind }) {
  if (kind === undefined) return false
  if (kind !== 'notice') throw new Error(`"${name}" is of an unknown kind, "${kind}"`)
  if (name !== LICENCES && !/^[A-Za-z0-9-]+-openstreetmap\.json$/.test(name)) throw new Error(`"${name}" cannot be a notice`)
  return true
}

export const onlyInvented = (files) => files.every(({ sources }) => sources.every((id) => id === 'invented'))
export const isExtract = (file) => isNotice(file) && file.name.endsWith(EXTRACT)

/** The id of a map or a place, out of the name of its file: isle-6 of isle-6-fine-0123456789abcdef.bin. */
const idOf = (name) => name.replace(/-(fine|light|site)-[0-9a-f]{16}\.bin$/, '')
/** The ids of the maps and places that OpenStreetMap had a part in, each once. */
export const drawnFromMap = (files) => [...new Set(files.filter((file) => !isNotice(file) && file.sources.includes('openstreetmap')).map(({ name }) => idOf(name)))]
/** Those that no extract among the files says it is behind. */
const withoutExtract = (files) => {
  const covered = new Set(files.filter(isExtract).flatMap(({ covers = [] }) => covers))
  return drawnFromMap(files).filter((id) => !covered.has(id))
}

/** An extract may only claim what is in its archive and has something of OpenStreetMap's in it. */
export function checkCovers(files) {
  const drawn = drawnFromMap(files)
  for (const { name, covers } of files.filter(isExtract)) {
    if (!covers?.length) throw new Error(`"${name}" does not say which maps it is behind`)
    const strange = covers.find((id) => !drawn.includes(id))
    if (strange !== undefined) throw new Error(`"${name}" says it is behind "${strange}", which is not a map or place of its archive drawn from OpenStreetMap`)
  }
}

/** The Open Database Licence wants its name and address in the data itself, for each layer that OpenStreetMap had a part in. */
export function licenceOf(parts) {
  const layers = parts.filter(({ sources }) => sources?.includes('openstreetmap')).map(({ name }) => name)
  const { licence: name, terms, wording } = APPROVED.openstreetmap
  return layers.length ? { name, terms, wording, layers } : undefined
}

/** What an archive must hold before it may have an address. */
export function checkNotices(name, files) {
  if (onlyInvented(files)) return
  if (!files.some((file) => isNotice(file) && file.name === LICENCES)) throw new Error(`"${name}" cannot be published without ${LICENCES}`)
  const bare = withoutExtract(files)
  if (bare.length) throw new Error(`"${name}" cannot be published without the OpenStreetMap data behind ${bare.join(' and ')}`)
}

const credits = (ids, sources) => [...ids].sort().map((id) => {
  const { title, licence, terms, address, wording } = sources[id]
  return `${title}\n${wording}\n${licence}: ${terms}\n${address}`
})
const used = (files) => new Set(files.flatMap(({ sources }) => sources))

/** Which files, and which layers of them, may be had under OpenStreetMap's licence. */
function shared(files) {
  const all = drawnFromMap(files)
  const behind = ({ covers = [] }) => (all.every((id) => covers.includes(id)) ? 'the maps and places were' : `${covers.join(' and ')} ${covers.length > 1 ? 'were' : 'was'}`)
  return files.flatMap((file) => {
    if (isExtract(file)) return [`${file.name}: all of it. It is the whole extract that ${behind(file)} made from${JSON.parse(file.bytes)?.leftOut ? ', less what lies near a private home, which is not on the maps either' : ''}.`]
    if (isNotice(file)) return []
    const { told } = open(file.bytes)
    if (told.kind !== 'site' || !told.licence) return []
    return [`${file.name}: its layers ${told.licence.layers.map((layer) => `"${layer}"`).join(' and ')}. The other credits of a layer stay with it.`]
  })
}

/** LICENCES.txt, for an archive of these files. The same files always give the same words, until the words in sources.mjs change. */
export function licencesFile(files) {
  const { licence, terms } = APPROVED.openstreetmap
  const under = shared(files)
  const text = [
    'The maps in this archive were made for the game To Good Wealth from other people\'s work. Pictures and heights were cropped, resampled\nand recoloured. Each source has a licence of its own, and asks for these words.',
    ...credits(used(files), APPROVED),
    ...(under.length ? [`You may have these, change them and pass them on under the ${licence}, ${terms}:\n\n${under.map((line) => `- ${line}`).join('\n')}`, BESIDE] : []),
    ...(files.some((file) => !isNotice(file) && file.sources.includes('openstreetmap') && open(file.bytes).told.kind === 'map') ? [NEAREST] : []),
    NO_BACKING,
    `No key or lock is used on any file. How to read them: ${HOW_TO_READ}`,
  ].join('\n\n')
  return { name: LICENCES, kind: 'notice', bytes: Buffer.from(`${text}\n`), sources: [...used(files)] }
}

/** Where the OpenStreetMap data behind a file of the page can be had: the address of its archive, once that is published. */
export const extractOf = (name, { archives = [] }) => archives.find(({ address, files }) => address && files.some((file) => file.name === name && file.sources.includes('openstreetmap')))?.address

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
