// The owner's own list of names that are never written here, which stays outside every repository. Whoever has one names it, once in each clone:
//   git config tgw.unsaid <file>      or TGW_UNSAID=<file>
// Each line is a name, or the part of one that would give it away. What may follow after a comma, as in the baker's private list, is left alone.
// The hook before a push then looks for them in all that is pushed. It says where one is, and never which, nor where the list is.
import { execFileSync } from 'node:child_process'
import { existsSync, readFileSync, realpathSync } from 'node:fs'
import { isAbsolute, relative, resolve } from 'node:path'

/** What was typed with an accent is found without one, and the other way round. Lines stay where they are. */
const plainly = (text) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()

/** Ready to look for these names. Gives back the lines that have one, counted from 1. However the words of a name are joined, in a path or over two lines, it is that name. */
export function unsaidIn(names) {
  const words = names.map((name) => plainly(name).match(/[\p{L}\p{N}]+/gu)).filter(Boolean)
  if (!words.length) return () => []
  const any = new RegExp(String.raw`(?<![\p{L}\p{N}])(?:${words.map((each) => each.join(String.raw`[^\p{L}\p{N}]{0,8}`)).join('|')})(?![\p{L}\p{N}])`, 'gu')
  return (said) => {
    const text = plainly(said)
    return [...new Set([...text.matchAll(any)].map(({ index }) => text.slice(0, index).split('\n').length))]
  }
}

/** The names on the list that this clone was told of, or null where it was told of none. On GitHub there is never one. */
export function readUnsaid(root, env = process.env) {
  if (env.GITHUB_ACTIONS) return null
  let path = env.TGW_UNSAID
  if (!path) try {
    path = execFileSync('git', ['config', '--type=path', 'tgw.unsaid'], { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  } catch {
    return null
  }
  if (!path) return null
  path = resolve(root, path)
  if (!existsSync(path)) {
    console.log('The list of names that are never said is not where this clone was told, so nothing was looked for.')
    return null
  }
  const within = relative(realpathSync(root), realpathSync(path))
  if (!within.startsWith('..') && !isAbsolute(within)) throw new Error('The list of names that are never said has to stay outside the repository')
  return readFileSync(path, 'utf8').replace(/^\uFEFF/, '').split('\n').map((line, at) => {
    const name = line.replace(/\s*,\s*-?\d+(?:\.\d+)?\s*,\s*-?\d+(?:\.\d+)?\s*$/, '').trim()
    if (/\d\.\d|°/.test(name)) throw new Error(`Line ${at + 1} of the list of names that are never said has a position that cannot be read, so its name would not be looked for`)
    return name
  }).filter(Boolean)
}
