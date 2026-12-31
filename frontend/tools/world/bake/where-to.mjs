// Where the baker may write. Maps have licences of their own and never go into git, so a folder inside a repository is refused.
import { existsSync } from 'node:fs'
import { dirname, join, relative, resolve, sep } from 'node:path'

/** The full path of a folder to write to. */
export function folderFor(to) {
  const folder = resolve(to)
  for (let up = folder; ; up = dirname(up)) {
    if (existsSync(join(up, '.git')) && !relative(up, folder).split(sep).join('/').startsWith('frontend/.world')) throw new Error(`${folder} is in a repository, and maps never go into git: name a folder outside it`)
    if (dirname(up) === up) return folder
  }
}
