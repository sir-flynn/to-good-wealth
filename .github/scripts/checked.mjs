// Decides whether a commit may be released: only if every test in check.yml has passed on exactly that commit.
// Usage: node checked.mjs COMMIT < runs, where runs are the "workflow_runs" that GitHub lists for it, one to a line.
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

// The weekly run only looks for vulnerabilities, and a pull request's tests what a merge would give, so neither says enough.
const FULL = ['push', 'workflow_dispatch']

/** The newest full run decides, by when it last started, as one that is run again keeps its number and its age. */
export function verdict(runs, commit) {
  if (!/^[0-9a-f]{40}$/.test(commit)) return { ok: false, why: 'Give the full 40-character commit.' }
  const [run] = runs
    .filter((each) => each.head_sha === commit && FULL.includes(each.event))
    .sort((a, b) => Date.parse(b.run_started_at) - Date.parse(a.run_started_at) || b.id - a.id)
  if (!run) return { ok: false, why: `Check has not run in full on ${commit}. Changes to only documents or designs start no run. ${byHand(commit)}` }
  if (run.status !== 'completed') return { ok: false, why: `Check is still going on ${commit}: ${run.html_url} Release it once that has passed.` }
  if (run.conclusion !== 'success') return { ok: false, why: `Check last ended as "${run.conclusion}" on ${commit}: ${run.html_url} If the commit is not to blame, run that again from its page.` }
  return { ok: true, why: `Check passed on ${commit}: ${run.html_url}` }
}

// GitHub starts a run on a branch and not on a commit, so an older commit gets a branch of its own for as long as that takes.
const byHand = (commit) => {
  const branch = `check-${commit.slice(0, 12)}`
  return 'To start one by hand, if this is the newest commit on main: '
    + 'gh workflow run check.yml --ref main. If it is an older one: '
    + `git push origin ${commit}:refs/heads/${branch} && gh workflow run check.yml --ref ${branch}, and once it has passed: git push origin --delete ${branch}`
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const runs = readFileSync(0, 'utf8').split('\n').filter(Boolean).map((line) => JSON.parse(line))
  const { ok, why } = verdict(runs, process.argv[2] ?? '')
  console.log(`::${ok ? 'notice' : 'error'}::${why}`)
  process.exitCode = ok ? 0 : 1
}
