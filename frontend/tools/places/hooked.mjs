import { execFileSync } from 'node:child_process'
import { realpathSync } from 'node:fs'
import { join, resolve } from 'node:path'

/** What to say in a clone that pushes without the guard of the maps, in one line, or null. GitHub's own machines push nothing. */
export function unhooked(root, env = process.env) {
  if (env.CI) return null
  const git = (...args) => execFileSync('git', args, { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim()
  let top
  try {
    top = git('rev-parse', '--show-toplevel')
  } catch {
    return null // it was downloaded, and not cloned
  }
  try {
    if (realpathSync(resolve(top, git('config', '--type=path', 'core.hooksPath'))) === realpathSync(join(top, '.githooks'))) return null
  } catch {
    // it is not set, or leads nowhere
  }
  return 'This clone pushes without the guard of the maps and the private homes. Turn it on once: git config core.hooksPath .githooks'
}
