import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { WITHDRAWN, checkArchive, checkLock, hashOf, nameOf, readLock } from './check.mjs'
import { bring, download } from './fetch.mjs'
import { mapFile, place } from './fixtures.mjs'
import { named, writeArchive } from './pack.mjs'
import { mapNotices } from './notices.mjs'
import { APPROVED } from './sources.mjs'
import { readTar, writeTar } from './tar.mjs'

let folder
let lockPath
beforeEach(() => {
  folder = mkdtempSync(join(tmpdir(), 'tgw-world-'))
  lockPath = join(folder, 'world.lock.json')
})
afterEach(() => rmSync(folder, { recursive: true, force: true }))

const archive = (files = place(), name = 'isle.tar') => writeArchive({ name, files, folder, read: { all: '2026-12-31' }, lockPath })
const lockNow = () => JSON.parse(readFileSync(lockPath, 'utf8'))
/** The line in the list that an archive would have if these files were what it is meant to hold. */
const listing = (tar, files) => ({ name: 'isle.tar', bytes: tar.length, sha256: hashOf(tar), files: files.map(({ name, bytes, sources }) => ({ name, bytes: bytes.length, sha256: hashOf(bytes), sources })) })

it('takes an archive that is what the list says', () => {
  const files = place()
  const listed = archive(files)
  expect(checkArchive(readFileSync(join(folder, 'isle.tar')), listed).map(({ name }) => name)).toEqual(files.map(({ name }) => name))
})

it('packs the same archive from the same files, whenever it is made', () => {
  expect(archive().sha256).toBe(archive(place(), 'isle.tar').sha256)
  expect(lockNow().archives).toHaveLength(1)
})

it.each(Object.entries(WITHDRAWN))('refuses %s, which was taken back, under its own name and under any other', (name, sums) => {
  archive()
  const other = lockNow()
  other.archives[0].name = name
  expect(() => checkLock(other)).toThrow('must not be used')
  expect(sums.length).toBeGreaterThan(0)
  for (const sha256 of sums) {
    const lock = lockNow()
    lock.archives[0].sha256 = sha256
    expect(() => checkLock(lock)).toThrow('must not be used')
  }
})

it('still lists an archive of the dreams that was not taken back', () => {
  expect(readLock().archives.some(({ name }) => name.startsWith('world-dreams-'))).toBe(true)
})

it('refuses an archive of the wrong size, and one with the wrong hash', () => {
  const files = place()
  const tar = writeTar(files)
  const listed = listing(tar, files)
  expect(() => checkArchive(Buffer.concat([tar, Buffer.alloc(512)]), listed)).toThrow('bytes, not')
  const changed = Buffer.from(tar)
  changed[600] ^= 1
  expect(() => checkArchive(changed, listed)).toThrow('does not match its hash')
})

it('refuses a file that is not on the list, one that is missing and one that is another than was listed', () => {
  const files = place()
  const more = writeTar([...files, named(mapFile({ level: 2 }))])
  expect(() => checkArchive(more, { ...listing(more, files) })).toThrow('not on the list')
  const fewer = writeTar(files.slice(1))
  expect(() => checkArchive(fewer, listing(fewer, files))).toThrow('has no "world-fine')
  const other = writeTar([{ ...files[0], bytes: files[1].bytes }, ...files.slice(1)])
  expect(() => checkArchive(other, listing(other, files))).toThrow('is not the file that was listed')
})

it('refuses a link, a folder and a name that would lead out of the folder', () => {
  const link = writeTar(place())
  link[156] = '2'.charCodeAt(0)
  resum(link)
  expect(() => readTar(link)).toThrow('not a plain file')
  const out = writeTar(place())
  out.fill(0, 0, 100)
  out.write('../../page/index.html', 0)
  resum(out)
  expect(() => readTar(out)).toThrow('a file with the name "../../page/index.html"')
  expect(() => writeTar([{ name: 'a/b.bin', bytes: Buffer.alloc(1) }])).toThrow('is no name')
})

/** Makes the first header of an archive honest about itself again. */
function resum(tar) {
  let total = 0
  for (let i = 0; i < 512; i++) total += i >= 148 && i < 156 ? 32 : tar[i]
  tar.write(`${total.toString(8).padStart(6, '0')}\0 `, 148, 'latin1')
}

it('refuses an archive that is damaged or cut short', () => {
  const tar = writeTar(place())
  expect(() => readTar(tar.subarray(0, 700))).toThrow('cut short')
  tar[5] ^= 1
  expect(() => readTar(tar)).toThrow('damaged')
})

it('refuses a picture too large to unpack, even in an archive with the right hashes', () => {
  const bytes = mapFile()
  const at = bytes.indexOf('RIFF')
  bytes.writeUInt16LE(16_383, at + 26)
  const files = [{ name: nameOf('isle-1-fine', bytes), bytes, sources: ['invented'] }]
  const tar = writeTar(files)
  expect(() => checkArchive(tar, listing(tar, files))).toThrow('16383 by 64')
})

it('refuses a file whose name does not hold its hash, or whose sources are not the ones listed', () => {
  const [file] = place()
  const renamed = writeTar([{ ...file, name: `world-fine-${'0'.repeat(16)}.bin` }])
  expect(() => checkArchive(renamed, listing(renamed, [{ ...file, name: `world-fine-${'0'.repeat(16)}.bin` }]))).toThrow('hash in its name')
  const tar = writeTar([file])
  expect(() => checkArchive(tar, listing(tar, [{ ...file, sources: ['openstreetmap'] }]))).toThrow('names other sources')
})

it('refuses a list with a licence, a wording, a day or a source missing', () => {
  archive()
  const spoil = (change) => {
    const lock = lockNow()
    change(lock)
    return () => checkLock(lock)
  }
  expect(spoil(() => {})).not.toThrow()
  expect(spoil(({ sources }) => { delete sources.invented.licence })).toThrow('has no licence')
  expect(spoil(({ sources }) => { sources.invented.wording = ' ' })).toThrow('has no wording')
  expect(spoil(({ sources }) => { sources.invented.wording = 'Ours' })).toThrow('not the one agreed')
  expect(spoil(({ sources }) => { delete sources.invented.read })).toThrow('on which day')
  expect(spoil(({ archives }) => { archives[0].files[0].sources = [] })).toThrow('does not say where it came from')
  expect(spoil(({ archives }) => { archives[0].files[0].sources = ['openstreetmap'] })).toThrow('is not described')
  expect(spoil(({ sources }) => { sources['sentinel-2-2018'] = { ...APPROVED['sentinel-2-2017'], read: '2026-12-30' } })).toThrow('not on the list of sources')
  expect(spoil(({ archives }) => { archives[0].address = 'http://github.com/x' })).toThrow('no proper address')
})

it('lets an archive be published nowhere but in a release of this repository, under its own name', () => {
  archive()
  const at = (address) => {
    const lock = lockNow()
    lock.archives[0].address = address
    return () => checkLock(lock)
  }
  const release = 'https://github.com/sir-flynn/to-good-wealth/releases/download'
  expect(at(`${release}/world-1/isle.tar`)).not.toThrow()
  for (const wrong of ['https://evil.example/isle.tar', 'https://github.com/x/y', `${release}/world-1/other.tar`, `${release}/../isle.tar`, `${release}/../../../../x/isle.tar`, `${release}/world-1/isle.tar?a`, `${release}.evil/world-1/isle.tar`, 7]) {
    expect(at(wrong), wrong).toThrow('no proper address')
  }
})

it('refuses an archive with something after its end, or in the gaps between its files', () => {
  const tar = writeTar(place())
  expect(() => readTar(Buffer.concat([tar, Buffer.from('more')]))).toThrow('beside its files')
  const gap = Buffer.from(tar)
  gap[511] = 1
  resum(gap)
  expect(() => readTar(gap)).toThrow('beside its files')
})

it('brings only what is there, and leaves the folder as it was when anything is wrong', async () => {
  archive()
  const lock = lockNow()
  const to = join(folder, 'maps')
  expect(await bring({ lock, from: folder, to })).toEqual([])
  expect(readdirSync(to)).toHaveLength(3)
  expect(await bring({ lock, from: join(folder, 'nowhere'), to: join(folder, 'other') })).toEqual(['isle.tar'])
  expect(readdirSync(join(folder, 'other'))).toEqual([])

  const tar = readFileSync(join(folder, 'isle.tar'))
  tar[700] ^= 1
  writeFileSync(join(folder, 'isle.tar'), tar)
  await expect(bring({ lock, from: folder, to })).rejects.toThrow('does not match its hash')
  expect(readdirSync(to)).toHaveLength(3)
  expect(readdirSync(folder).filter((name) => name.startsWith('maps-new-'))).toEqual([])
})

it('leaves a folder alone that holds more than maps, before it fetches anything', async () => {
  archive()
  const to = join(folder, 'mine')
  mkdirSync(to)
  writeFileSync(join(to, 'work.txt'), 'x')
  const ask = vi.fn()
  await expect(bring({ lock: lockNow(), from: folder, to, ask })).rejects.toThrow('left alone')
  expect(readdirSync(to)).toEqual(['work.txt'])
})

it('never puts nothing in the place of good maps', async () => {
  archive()
  const to = join(folder, 'maps')
  await bring({ lock: lockNow(), from: folder, to })
  expect(await bring({ lock: lockNow(), to, ask: vi.fn() })).toEqual(['isle.tar']) // nothing is published yet
  expect(readdirSync(to)).toHaveLength(3)
  expect(readdirSync(folder).filter((name) => name.startsWith('maps-new-'))).toEqual([])
})

it('asks for nothing while nothing is published', async () => {
  archive()
  const ask = vi.fn()
  expect(await bring({ lock: lockNow(), to: join(folder, 'maps'), ask })).toEqual(['isle.tar'])
  expect(ask).not.toHaveBeenCalled()
})

const published = { name: 'isle.tar', address: 'https://github.com/someone/game/releases/download/world-1/isle.tar', bytes: 10 }
const sent = (bytes) => new Response(new Uint8Array(bytes))
const onTo = (location) => new Response(null, { status: 302, headers: { location } })

it('downloads from GitHub, follows it to where it keeps its files, and shows no token', async () => {
  const ask = vi.fn().mockResolvedValueOnce(onTo('https://release-assets.githubusercontent.com/isle')).mockResolvedValueOnce(sent(10))
  expect(await download(published, ask)).toHaveLength(10)
  expect(ask.mock.calls[1][0].hostname).toBe('release-assets.githubusercontent.com')
  for (const [, options] of ask.mock.calls) {
    expect(options).toMatchObject({ credentials: 'omit', redirect: 'manual' })
    expect(options.headers).toBeUndefined()
  }
})

it('stops a download that grows too large, leaves the hosts we know, or goes round in circles', async () => {
  await expect(download(published, async () => sent(11))).rejects.toThrow('larger than the 10 bytes')
  await expect(download(published, async () => onTo('https://example.com/isle'))).rejects.toThrow('not allowed')
  await expect(download(published, async () => onTo('http://github.com/isle'))).rejects.toThrow('not allowed')
  await expect(download(published, async () => onTo(published.address))).rejects.toThrow('too often')
  await expect(download(published, async () => new Response(null, { status: 404 }))).rejects.toThrow('404')
})

it('names the sources of published maps among the licences on the site, and says nothing of the others', () => {
  archive()
  const lock = lockNow()
  expect(mapNotices(lock)).toEqual([])
  lock.archives[0].address = 'https://github.com/sir-flynn/to-good-wealth/releases/download/world-1/isle.tar'
  expect(mapNotices(lock).join()).toContain(APPROVED.invented.wording)
})

it('has a list in the repository that is in order, and all of it published', () => {
  const lock = readLock()
  expect(lock.archives.map(({ name }) => name)).toContain('world-scotland-3.tar')
  // Publishing is the owner's to decide: a release goes out only with all of them.
  expect(lock.archives.filter(({ address }) => !address)).toEqual([])
})

it('fails a release that would go out without all of its archives', () => {
  const tool = fileURLToPath(new URL('fetch.mjs', import.meta.url))
  const run = (...more) => spawnSync(process.execPath, [tool, '--from', folder, '--to', join(folder, 'maps'), ...more], { encoding: 'utf8' })
  expect(run('--all')).toMatchObject({ status: 1, stderr: expect.stringContaining('no flights') })
  expect(run().status).toBe(0)
})
