// Plays the parts listed in .github/simulations.json, for simulate.yml. The same commands work by hand, from anywhere in the repository:
//   node .github/scripts/simulate.mjs plan          checks the list and prints it
//   node .github/scripts/simulate.mjs play <name>   plays one part
// Everything in the list reaches Go as an argument or a variable of its own, and never as part of a shell line.
import { spawnSync } from 'node:child_process'
import { appendFileSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

export const MOST_PARTS = 60
const SUMMARY_ROOM = 900_000 // GitHub takes no more than 1 MiB for one step
const here = dirname(fileURLToPath(import.meta.url))

// Only what the simulations read may be set, so that no list can change where Go looks for things or what GitHub does next.
const SETTING = /^(RACE|EMPIRE|DREAM|ESCAPE|GRIND)_[A-Z_]+$/

/** Gives the parts with every field filled in, or says what is wrong with the list. */
export function check(parts) {
  if (!Array.isArray(parts) || parts.length < 1 || parts.length > MOST_PARTS) throw new Error(`list between 1 and ${MOST_PARTS} parts`)
  const names = new Set()
  return parts.map(({ name, run, tags = '', env = {}, ...rest }) => {
    if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]{0,60}$/.test(name)) throw new Error(`"${name}" is no name for a part: use small letters, digits and hyphens`)
    if (names.has(name)) throw new Error(`two parts are called ${name}`)
    names.add(name)
    const extra = Object.keys(rest)
    if (extra.length > 0) throw new Error(`${name}: nothing reads ${extra.join(', ')}`)
    if (typeof run !== 'string' || !run.trim()) throw new Error(`${name}: say which tests to run`)
    if (typeof tags !== 'string' || !/^([a-z]+(,[a-z]+)*)?$/.test(tags)) throw new Error(`${name}: tags are words with commas between them`)
    for (const [key, value] of Object.entries(env)) {
      if (!SETTING.test(key)) throw new Error(`${name}: ${key} is no setting of a simulation`)
      if (typeof value !== 'string' && typeof value !== 'number') throw new Error(`${name}: ${key} has to be text or a number`)
    }
    return { name, run, tags, env: Object.fromEntries(Object.entries(env).map(([key, value]) => [key, String(value)])) }
  })
}

/** What Go is asked to do for one part. */
export function goArguments({ run, tags }) {
  return ['test', ...(tags ? ['-tags', tags] : []), './internal/game', '-run', run, '-count=1', '-v', '-timeout', '170m']
}

/** What Go printed, without the lines that only say that a test began or waited, and cut from the top if it is too long to show. */
export function shown(output) {
  const lines = output.split('\n').filter((line) => !/^\s*=== (RUN|PAUSE|CONT|NAME)\b/.test(line)).join('\n').trim()
  return lines.length > SUMMARY_ROOM ? `(the beginning is in the artifact)\n${lines.slice(-SUMMARY_ROOM)}` : lines
}

const list = () => check(JSON.parse(readFileSync(join(here, '..', 'simulations.json'), 'utf8')))

function play(name) {
  const part = list().find((p) => p.name === name)
  if (!part) throw new Error(`no part is called ${name}`)
  const began = Date.now()
  const done = spawnSync('go', goArguments(part), {
    cwd: join(here, '..', '..', 'backend'), env: { ...process.env, ...part.env }, encoding: 'utf8', maxBuffer: 256 * 1024 * 1024,
  })
  if (done.error) throw done.error
  const output = `${done.stdout}${done.stderr}`
  const nothing = output.includes('no tests to run')
  const minutes = ((Date.now() - began) / 60_000).toFixed(1)
  const settings = Object.entries(part.env).map(([key, value]) => `${key}=${value}`).join(' ')
  const verdict = nothing ? 'no test has that name' : done.status === 0 ? 'passed' : 'something is not where it is meant to be'
  const head = `${part.name}: ${verdict}, in ${minutes} minutes\n-run ${part.run}${part.tags ? ` -tags ${part.tags}` : ''} ${settings}`.trim()
  console.log(`${head}\n\n${shown(output)}`)
  writeFileSync(process.env.SIMULATION_OUTPUT || `${part.name}.log`, `${head}\n\n${output}`)
  // Indented, so that nothing a test prints is taken for formatting.
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `### ${part.name}\n\n${`${head}\n\n${shown(output)}`.replace(/^/gm, '    ')}\n`)
  return nothing ? 1 : (done.status ?? 1)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [what, name] = process.argv.slice(2)
  if (what === 'plan') {
    const names = JSON.stringify(list().map((p) => p.name))
    console.log(names)
    if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `names=${names}\n`)
  } else if (what === 'play') {
    process.exitCode = play(name)
  } else {
    console.error('usage: simulate.mjs plan | play <name>')
    process.exitCode = 2
  }
}
