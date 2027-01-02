import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { MOST_PARTS, check, goArguments, shown } from './simulate.mjs'

const part = { name: 'normal-2', run: 'TestTheRace', tags: 'balance', env: { RACE_GAMES: 400, RACE_PLAYERS: '2' } }

test('the list in the repository is a good one', () => {
  check(JSON.parse(readFileSync(new URL('../simulations.json', import.meta.url), 'utf8')))
})

test('a part keeps its settings, as text', () => {
  assert.deepEqual(check([part]), [{ ...part, env: { RACE_GAMES: '400', RACE_PLAYERS: '2' } }])
  assert.deepEqual(check([{ name: 'plain', run: 'TestBot' }]), [{ name: 'plain', run: 'TestBot', tags: '', env: {} }])
})

test('a list that could do anything but choose simulations is refused', () => {
  const bad = [
    [], {}, Array.from({ length: MOST_PARTS + 1 }, (_, i) => ({ ...part, name: `p${i}` })),
    [part, part],
    [{ ...part, name: '../out' }], [{ ...part, name: '$(id)' }], [{ ...part, name: undefined }],
    [{ ...part, run: '' }], [{ ...part, run: 7 }],
    [{ ...part, tags: 'balance -exec=sh' }],
    [{ ...part, games: 400 }],
    [{ ...part, env: { PATH: '/tmp' } }], [{ ...part, env: { GOFLAGS: '-exec=sh' } }], [{ ...part, env: { GITHUB_ENV: 'x' } }],
    [{ ...part, env: { RACE_GAMES: ['1'] } }],
  ]
  for (const parts of bad) assert.throws(() => check(parts), undefined, JSON.stringify(parts).slice(0, 100))
})

test('the pattern is one argument, whatever is in it', () => {
  const args = goArguments({ run: 'TestTheRace/2_players; rm -rf .', tags: '' })
  assert.equal(args[args.indexOf('-run') + 1], 'TestTheRace/2_players; rm -rf .')
  assert.equal(args.includes('-tags'), false)
  assert.equal(goArguments(part)[1], '-tags')
})

test('the summary leaves out what only says that a test began', () => {
  assert.equal(shown('=== RUN   TestA\n    === CONT  TestA/b\n    a_test.go:1: won 76%\n--- PASS: TestA\n'), 'a_test.go:1: won 76%\n--- PASS: TestA')
  assert.ok(shown('x'.repeat(2_000_000)).length < 1_000_000)
})
