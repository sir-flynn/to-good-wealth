// What the tools for places may be told, and where they may write.
import { existsSync, realpathSync } from 'node:fs'
import { dirname, relative, resolve, isAbsolute, join, sep } from 'node:path'
import { frontend } from '../serve.mjs'

/** Ids and the names of views become names of files, so they are letters, digits and dashes alone. */
export const isPlain = (name) => /^[a-z0-9]+(-[a-z0-9]+)*$/i.test(name)

/** Where a path really leads, through any links on the way to it, though the last of it may not be there yet. */
const real = (path) => (existsSync(path) ? realpathSync(path) : join(real(dirname(path)), relative(dirname(path), path)))

/** Whether a folder is in this repository, which is public. */
export function isInside(folder, repository = join(frontend, '..')) {
  const way = relative(real(resolve(repository)), real(resolve(folder)))
  return way !== '..' && !way.startsWith(`..${sep}`) && !isAbsolute(way)
}
