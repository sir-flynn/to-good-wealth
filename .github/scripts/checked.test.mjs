import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import test from 'node:test'
import { fileURLToPath } from 'node:url'
import { rehearsed, verdict } from './checked.mjs'

const COMMIT = 'a'.repeat(40)
const at = (minute) => new Date(Date.UTC(2026, 0, 1, 0, minute)).toISOString()
/** A run as GitHub lists it, started so many minutes in. */
const run = (minute, conclusion, more = {}) => ({
  id: 1000 + minute, head_sha: COMMIT, event: 'push', run_attempt: 1, created_at: at(minute), run_started_at: at(minute),
  status: conclusion ? 'completed' : 'in_progress', conclusion, html_url: `https://github.test/runs/${1000 + minute}`, ...more,
})
const passes = (...runs) => assert.equal(verdict(runs, COMMIT).ok, true)
const refused = (says, ...runs) => {
  const { ok, why } = verdict(runs, COMMIT)
  assert.equal(ok, false)
  assert.match(why, says)
}

test('a full run that passed is enough, from a push or by hand', () => {
  passes(run(1, 'success'))
  passes(run(1, 'success', { event: 'workflow_dispatch' }))
})

test('no run at all is refused, and says how to start one', () => {
  refused(/has not run in full/)
  refused(/gh workflow run check\.yml --ref main/)
  refused(new RegExp(`git push origin ${COMMIT}:refs/heads/check-a{12} && gh workflow run check\\.yml --ref check-a{12}`))
})

test('the weekly run and a pull request count for nothing, whatever they say', () => {
  for (const event of ['schedule', 'pull_request', 'pull_request_target', 'something new']) {
    refused(/has not run in full/, run(1, 'success', { event }))
    passes(run(1, 'success'), run(2, 'failure', { event }))
    refused(/"failure"/, run(1, 'failure'), run(2, 'success', { event }))
  }
})

test('a run on another commit counts for nothing', () => {
  refused(/has not run in full/, run(1, 'success', { head_sha: 'b'.repeat(40) }))
})

test('the newest full run decides, in whatever order they are listed', () => {
  const passed = run(1, 'success')
  const failed = run(2, 'failure')
  refused(/"failure".*runs\/1002/, passed, failed)
  refused(/"failure".*runs\/1002/, failed, passed)
  passes(run(1, 'failure'), run(2, 'success'))
})

test('anything but a pass is refused', () => {
  for (const conclusion of ['failure', 'cancelled', 'timed_out', 'skipped', 'neutral', 'startup_failure', 'action_required', 'stale']) {
    refused(new RegExp(`"${conclusion}"`), run(1, conclusion))
  }
})

test('a run that ended badly is started anew, as running it again on main would cut a newer one short', () => {
  for (const conclusion of ['failure', 'cancelled']) {
    refused(/gh workflow run check\.yml --ref main/, run(1, conclusion))
    refused(new RegExp(`git push origin ${COMMIT}:refs/heads/check-a{12} && gh workflow run check\\.yml --ref check-a{12}`), run(1, conclusion))
    assert.doesNotMatch(verdict([run(1, conclusion)], COMMIT).why, /again/)
  }
})

test('one that is still going has to be waited for, even after a pass', () => {
  for (const status of ['queued', 'in_progress', 'waiting', 'requested', 'pending']) {
    refused(/still going/, run(1, 'success'), run(2, null, { status }))
  }
})

test('one that is run again counts from then, and by its latest attempt', () => {
  const again = { run_attempt: 2, run_started_at: at(9) }
  passes(run(1, 'success', again), run(2, 'failure'))
  refused(/"failure"/, run(1, 'failure', again), run(2, 'success'))
  refused(/still going/, run(1, null, again), run(2, 'success'))
})

test('something that is not a full commit is refused', () => {
  for (const commit of ['', 'main', 'aaaaaaa', `${COMMIT}\n::set-output::`, 'A'.repeat(40)]) assert.equal(verdict([run(1, 'success')], commit).ok, false)
})

const EARLIER = 'b'.repeat(40)
const OLDEST = 'c'.repeat(40)
const HISTORY = [COMMIT, EARLIER, OLDEST]
const on = (commit, minute, conclusion, more) => run(minute, conclusion, { head_sha: commit, ...more })
const unrehearsed = (says, ...runs) => {
  const { ok, why } = rehearsed(runs, COMMIT, HISTORY)
  assert.equal(ok, false)
  assert.match(why, says)
}

test('the last rehearsal on the way to a commit has to have passed', () => {
  assert.equal(rehearsed([on(COMMIT, 3, 'success'), on(EARLIER, 2, 'failure')], COMMIT, HISTORY).ok, true)
  assert.equal(rehearsed([on(EARLIER, 2, 'success'), on(OLDEST, 1, 'failure')], COMMIT, HISTORY).ok, true)
  unrehearsed(/"failure" on a{40}.*gh workflow run rehearse\.yml --ref main/, on(COMMIT, 3, 'failure'), on(EARLIER, 2, 'success'))
  unrehearsed(/"cancelled" on a{40}/, on(COMMIT, 3, 'cancelled'), on(EARLIER, 2, 'success'))
  unrehearsed(/still going on a{40}/, on(COMMIT, 3, null), on(EARLIER, 2, 'success'))
})

test('a later commit that has no rehearsal does not hide one that failed', () => {
  unrehearsed(/"failure" on b{40}/, on(EARLIER, 2, 'failure'), on(OLDEST, 1, 'success'))
  unrehearsed(/"failure" on b{40}/, on(EARLIER, 2, 'failure'), on(OLDEST, 9, 'success')) // even if the older one was tried since
})

test('a rehearsal of something else counts for nothing', () => {
  unrehearsed(/has not been rehearsed/)
  unrehearsed(/has not been rehearsed/, on('d'.repeat(40), 1, 'success'))
  for (const history of [[], [EARLIER, COMMIT]]) assert.equal(rehearsed([on(COMMIT, 1, 'success')], COMMIT, history).ok, false)
})

const script = fileURLToPath(new URL('checked.mjs', import.meta.url))
const lines = (runs) => runs.map((each) => `${JSON.stringify(each)}\n`).join('')
const ask = (checks, rehearsals = lines([on(EARLIER, 1, 'success')])) => {
  const folder = mkdtempSync(join(tmpdir(), 'checked-'))
  try {
    const files = Object.entries({ checks, rehearsals, history: HISTORY.map((each) => `${each}\n`).join('') }).map(([name, text]) => {
      writeFileSync(join(folder, name), text)
      return join(folder, name)
    })
    return spawnSync(process.execPath, [script, COMMIT, ...files], { encoding: 'utf8' })
  } finally {
    rmSync(folder, { recursive: true })
  }
}

test('the command reads every line it is given, and fails unless both have passed', () => {
  const older = Array.from({ length: 150 }, (_, i) => run(i, 'success')) // more than fit on a page
  const good = ask(lines(older))
  assert.equal(good.status, 0)
  assert.match(good.stdout, /^::notice::Check passed.*\n::notice::The rehearsal of the server passed/)
  const bad = ask(lines([...older, run(500, 'failure')]))
  assert.equal(bad.status, 1)
  assert.match(bad.stdout, /^::error::.*runs\/1500/)
  assert.equal(ask('').status, 1)
  const unready = ask(lines(older), lines([on(EARLIER, 1, 'failure')]))
  assert.equal(unready.status, 1)
  assert.match(unready.stdout, /::error::The rehearsal/)
  assert.equal(ask(lines(older), '').status, 1)
  assert.equal(spawnSync(process.execPath, [script, COMMIT]).status, 1)
  assert.notEqual(ask('{"message":"Not Found"}').status, 0)
  assert.notEqual(ask('<html>').status, 0)
})

test('a run that was pushed or started by hand always plays everything', () => {
  const check = readFileSync(new URL('../workflows/check.yml', import.meta.url), 'utf8')
  assert.match(check, /^ {2}workflow_dispatch:.*\n\n/m) // nothing to choose, such as playing only some of it
  const conditions = [...check.matchAll(/^ {4}if: (.+)$/gm)].map(([, condition]) => condition)
  assert.deepEqual([...new Set(conditions)], ["github.event_name != 'schedule'"])
  // A step may be left out only for the browser it is not for, or run even after another has failed.
  const steps = [...check.matchAll(/^ {6,8}(?:- )?if: (.+)$/gm)].map(([, condition]) => condition.replace(/ #.*/, ''))
  const allowed = ["matrix.browser == 'chromium'", "matrix.browser == 'firefox'", "${{ !cancelled() && steps.installed.outcome == 'success' }}", '${{ !cancelled() }}']
  assert.deepEqual([...new Set(steps)].sort(), allowed.sort())
  assert.equal([...check.matchAll(/\bif:/g)].length, conditions.length + steps.length)
})

test('no failure is let pass, in the checks or in the rehearsal', () => {
  for (const file of ['check', 'rehearse']) {
    const workflow = readFileSync(new URL(`../workflows/${file}.yml`, import.meta.url), 'utf8')
    assert.doesNotMatch(workflow, /continue-on-error|\|\| *(true|:)/)
  }
})

test('the server is rehearsed whenever a program or a script that it runs has changed', () => {
  const rehearse = readFileSync(new URL('../workflows/rehearse.yml', import.meta.url), 'utf8')
  const paths = [...rehearse.matchAll(/^ {6}- (.+)$/gm)].map(([, path]) => path)
  for (const path of ['infra/server', 'backend/cmd/front', 'backend/internal/front', 'backend/cmd/server', 'backend/internal/server']) assert(paths.includes(`${path}/**`), path)
})

// The conditions in release.yml, tried with every way the jobs before them can end.
test('nothing is deployed without a pass, except a bundle that is stored already', () => {
  const release = readFileSync(new URL('../workflows/release.yml', import.meta.url), 'utf8')
  const job = (name) => release.split(/^ {2}(?=[a-z]+:$)/m).find((part) => part.startsWith(`${name}:\n`))
  const needs = (name) => /^ {4}needs: \[?([^\]\n]+)/m.exec(job(name))[1].split(', ')
  const condition = (name) => /^ {4}if: (?:>-\n)?((?:.|\n {6})+)/m.exec(job(name))[1]
  const would = (name, jobs, mode) => Function('needs', 'inputs', 'cancelled', `return ${condition(name)}`)(jobs, { mode }, () => false)
  assert.deepEqual(needs('checked'), ['look'])
  assert.deepEqual(needs('build'), ['look', 'checked']) // a job runs only if all that it needs passed, unless its condition says otherwise
  assert.doesNotMatch(condition('build'), /always|cancelled|failure/)
  assert.deepEqual(needs('deploy'), ['look', 'build'])

  const ends = ['success', 'failure', 'cancelled', 'skipped']
  for (const looked of ends) for (const stored of ['yes', 'no', '']) for (const checked of ends) for (const mode of ['page', 'full', 'upload-only']) {
    const look = { result: looked, outputs: { stored } }
    const mayBuild = looked === 'success' && checked === 'success' && would('build', { look }, mode)
    for (const built of mayBuild ? ends : ['skipped']) {
      const deploys = would('deploy', { look, build: { result: built } }, mode)
      const expected = looked === 'success' && (built === 'success' || (stored === 'yes' && mode !== 'upload-only'))
      assert.equal(deploys, expected, `look ${looked}, stored ${stored}, checked ${checked}, build ${built}, ${mode}`)
      if (deploys) assert(stored === 'yes' || checked === 'success')
    }
  }
})
