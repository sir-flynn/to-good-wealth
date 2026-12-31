// Decides whether a commit may be released: only if every test in check.yml has passed on exactly that commit, and the server's
// newest rehearsal up to it has passed as well.
// Usage: node checked.mjs COMMIT CHECKS REHEARSALS HISTORY, which name three files. The first two hold the "workflow_runs" that
// GitHub lists for each workflow, one to a line. The last holds the commits that led to this one on main, newest first.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The weekly run only looks for vulnerabilities, and a pull request's tests what a merge would give, so neither says enough.
const FULL = ['push', 'workflow_dispatch']

/** The newest full run decides, by when it last started, as one that is run again keeps its number and its age. */
const newest = (runs, commit) => runs
  .filter((each) => each.head_sha === commit && FULL.includes(each.event))
  .sort((a, b) => Date.parse(b.run_started_at) - Date.parse(a.run_started_at) || b.id - a.id)[0]

const no = (why) => ({ ok: false, why })

/** By hand and not by running an old one again: on main that would cut short the run of a newer commit, and after 30 days GitHub refuses. */
const judge = (name, file, run, commit) => {
  if (run.status !== 'completed') return no(`${name} is still going on ${run.head_sha}: ${run.html_url} Release it once that has passed.`)
  if (run.conclusion !== 'success') return no(`${name} last ended as "${run.conclusion}" on ${run.head_sha}: ${run.html_url} If the code is not to blame, start a new run. ${byHand(commit, file)}`)
  return { ok: true, why: `${name} passed on ${run.head_sha}: ${run.html_url}` }
}

export function verdict(runs, commit) {
  if (!/^[0-9a-f]{40}$/.test(commit)) return no('Give the full 40-character commit.')
  const run = newest(runs, commit)
  if (!run) return no(`Check has not run in full on ${commit}. Changes to only documents or designs start no run. ${byHand(commit, 'check.yml')}`)
  return judge('Check', 'check.yml', run, commit)
}

/** Most commits have no rehearsal, as they change nothing that it tries. The last one before them then speaks for them too. */
export function rehearsed(runs, commit, history) {
  if (history[0] !== commit) return no(`The history given does not start at ${commit}.`)
  const last = history.find((each) => newest(runs, each))
  if (!last) return no(`The server has not been rehearsed on ${commit} or before it. ${byHand(commit, 'rehearse.yml')}`)
  return judge('The rehearsal of the server', 'rehearse.yml', newest(runs, last), commit)
}

// GitHub starts a run on a branch and not on a commit, so an older commit gets a branch of its own for as long as that takes.
const byHand = (commit, file) => {
  const branch = `check-${commit.slice(0, 12)}`
  return 'To start one by hand, if this is the newest commit on main: '
    + `gh workflow run ${file} --ref main. If it is an older one: `
    + `git push origin ${commit}:refs/heads/${branch} && gh workflow run ${file} --ref ${branch}, and once it has passed: git push origin --delete ${branch}`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [commit = '', ...files] = process.argv.slice(2)
  const [checks, rehearsals, history] = files.map((file) => readFileSync(file, 'utf8').split('\n').filter(Boolean))
  const read = (lines) => lines.map((line) => JSON.parse(line))
  for (const { ok, why } of [verdict(read(checks), commit), rehearsed(read(rehearsals), commit, history)]) {
    console.log(`::${ok ? 'notice' : 'error'}::${why}`)
    if (!ok) process.exitCode = 1
  }
}
