// Makes the light maps, half as wide, from the fine ones: node tools/world/smaller.mjs <folder of fine maps> <folder for the light ones>
// It needs sharp, which is not one of the page's packages: WORLD_SHARP says where one is, until the baker brings its own.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { join, resolve } from 'node:path'

const [from, to] = process.argv.slice(2).map((path) => resolve(path))
const sharp = createRequire(import.meta.url)(process.env.WORLD_SHARP ?? 'sharp')
/** The best that any of the fine ones were made at. */
const QUALITY = { colour: 74, relief: 62, water: 62, lights: 60, cloud: 60 }

mkdirSync(to, { recursive: true })
for (const name of readdirSync(from)) {
  const file = readFileSync(join(from, name))
  if (name.endsWith('.bin')) writeFileSync(join(to, name), file) // heights are coarse already
  if (!name.endsWith('.webp')) continue
  const kind = name.slice(name.indexOf('-') + 1, -'.webp'.length)
  const picture = sharp(file)
  const { width } = await picture.metadata()
  const small = picture.resize(width / 2, null, { kernel: 'lanczos3' })
  const made = await (kind === 'colour' ? small : small.greyscale()).webp({ quality: QUALITY[kind], effort: 6, smartSubsample: kind === 'colour' }).toBuffer()
  writeFileSync(join(to, name), made)
  console.log(`${name}: ${width} wide, ${file.length} bytes; now ${width / 2}, ${made.length}`)
}
