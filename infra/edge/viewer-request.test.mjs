// Run with: node --test infra/edge/*.test.mjs
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { runInNewContext } from 'node:vm'

// The function's only copy is the indented block in the template.
const template = readFileSync(new URL('../edge.yaml', import.meta.url), 'utf8')
const [, indent, block] = template.match(/^( +)FunctionCode: \|\n((?:\1 {2}.*\n|\n)+)/m)
const code = block.replaceAll(new RegExp(`^${indent}  `, 'gm'), '')
const handler = runInNewContext(`${code}\nhandler`)

/** Calls the function the way CloudFront does, and gives back plain values to compare. */
function visit(address, { headers = {}, cookies = {} } = {}) {
  const url = new URL(address)
  const wrap = (entries) => Object.fromEntries([...entries].map(([name, value]) => [name, { value }]))
  const request = {
    method: 'GET',
    uri: url.pathname,
    querystring: wrap(url.searchParams),
    headers: wrap(Object.entries({ host: url.host, ...headers })),
    cookies: wrap(Object.entries(cookies)),
    rawQueryString: () => url.search.slice(1) || undefined,
  }
  return JSON.parse(JSON.stringify(handler({ version: '1.0', request })))
}

test('www moves to the bare domain and keeps the invite', () => {
  const answer = visit('https://www.togoodwealth.com/?room=K7QMR&a=b%20c&a=2')
  assert.equal(answer.statusCode, 301)
  assert.equal(answer.headers.location.value, 'https://togoodwealth.com/?room=K7QMR&a=b%20c&a=2')
})

test('www without a query gets no stray question mark', () => {
  assert.equal(visit('https://www.togoodwealth.com/privacy').headers.location.value, 'https://togoodwealth.com/privacy')
})

test('nothing a visitor can vary reaches the cache key', () => {
  const plain = visit('https://togoodwealth.com/assets/index.js')
  const junk = visit('https://togoodwealth.com/assets/index.js?junk=1&v=2', {
    headers: {
      origin: 'https://togoodwealth.com',
      'x-http-method': 'PUT',
      'x-http-method-override': 'PUT',
      'x-method-override': 'PUT',
    },
    cookies: { session: 'abc' },
  })
  assert.deepEqual(junk, plain)
  assert.deepEqual(junk.querystring, {})
  assert.deepEqual(junk.cookies, {})
})

test('sound files keep their version and nothing else', () => {
  assert.deepEqual(visit('https://togoodwealth.com/audio/music/lobby.mp3?v=a3cb999b&junk=1').querystring, { v: { value: 'a3cb999b' } })
  assert.deepEqual(visit('https://togoodwealth.com/audio/manifest.json').querystring, {})
})

test('headers the server and cache need are left alone', () => {
  const headers = { range: 'bytes=0-99', 'if-none-match': '"x"', 'accept-encoding': 'br' }
  const answer = visit('https://togoodwealth.com/audio/music/lobby.mp3', { headers })
  for (const [name, value] of Object.entries(headers)) assert.equal(answer.headers[name].value, value)
  assert.equal(answer.uri, '/audio/music/lobby.mp3')
})

test('a socket under a disguised path is refused', () => {
  assert.equal(visit('https://togoodwealth.com/%77s', { headers: { 'sec-websocket-key': 'x', origin: 'https://elsewhere.example' } }).statusCode, 400)
})

test('it avoids for...of, which works here but not in CloudFront', () => {
  assert.doesNotMatch(code, /\bfor\s*\([^)]*\bof\b/)
})
