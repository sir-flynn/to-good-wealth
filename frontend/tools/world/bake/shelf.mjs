// Where the baker keeps things: tiles as they came, each map's own squares, and what is made of them. All of it is outside git.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { named } from '../pack.mjs'

/** Where a map or a place is, in a few words, so that work done for somewhere else is not taken for its own once it has moved. */
export const spotOf = ({ lat, lng, half, turn = 0 }) => [lat, lng, ...(half ? [half, turn] : [])].join(' ')

export function shelfIn(root) {
  const made = join(root, 'made')
  const put = (path, bytes) => {
    mkdirSync(dirname(path), { recursive: true })
    writeFileSync(`${path}.${process.pid}`, bytes)
    renameSync(`${path}.${process.pid}`, path)
  }
  const find = (what) => {
    const wanted = new RegExp(`^${what}-[0-9a-f]{16}\\.bin$`)
    const name = existsSync(made) ? readdirSync(made).find((each) => wanted.test(each)) : undefined
    return name && join(made, name)
  }
  return {
    root, made,
    tiles: join(root, 'tiles'),
    /**
     * The work done for one map or place. `spot` says for where: a piece kept for any other is done again, or with `still`, when
     * nothing may be fetched, turned away.
     */
    of(id, spot, { still = false } = {}) {
      const path = (name) => join(root, 'work', id, name)
      const has = (name) => existsSync(path(name)) && existsSync(`${path(name)}.for`) && readFileSync(`${path(name)}.for`, 'utf8') === spot
      const keep = (name, bytes) => {
        rmSync(`${path(name)}.for`, { force: true }) // so that a stop half way leaves nothing that looks whole
        put(path(name), bytes)
        put(`${path(name)}.for`, spot)
      }
      const lacking = (name) => {
        if (still) throw new Error(existsSync(path(name)) ? `was gathered for another spot, or before that was noted (${name}): gather it again` : `is not gathered yet (${name})`)
      }
      return {
        has,
        /** One list of numbers, worked out once. Null is kept too. */
        async numbers(name, Kind, make) {
          if (!has(name)) {
            lacking(name)
            const list = await make()
            keep(name, list ? deflateRawSync(Buffer.from(list.buffer, list.byteOffset, list.byteLength), { level: 1 }) : Buffer.alloc(0))
            return list
          }
          const bytes = readFileSync(path(name))
          if (!bytes.length) return null
          const plain = inflateRawSync(bytes)
          return new Kind(plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.length))
        },
        async words(name, make) {
          if (!has(name)) {
            lacking(name)
            keep(name, deflateRawSync(JSON.stringify(await make()), { level: 6 }))
          }
          return JSON.parse(inflateRawSync(readFileSync(path(name))))
        },
      }
    },
    /** A finished file by what it is, such as "petra-4-fine". */
    find,
    /** Whether a finished file is there and was made from what `mark` stands for: see made.mjs. */
    isFrom(what, mark) {
      const path = find(what)
      return Boolean(path) && existsSync(`${path}.for`) && readFileSync(`${path}.for`, 'utf8') === mark
    },
    /** Puts a finished file in place of the one before it, with the mark of what it was made from beside it. */
    finish(file, mark) {
      const { name, bytes } = named(file)
      const path = join(made, name)
      const before = find(name.slice(0, -21))
      if (before) rmSync(`${before}.for`, { force: true })
      put(path, bytes)
      if (before && before !== path) rmSync(before)
      if (mark) put(`${path}.for`, mark)
      return { name, bytes: bytes.length }
    },
  }
}
