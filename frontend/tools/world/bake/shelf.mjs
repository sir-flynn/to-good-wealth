// Where the baker keeps things: tiles as they came, each map's own squares, and what is made of them. All of it is outside git.
import { existsSync, mkdirSync, readFileSync, readdirSync, renameSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { deflateRawSync, inflateRawSync } from 'node:zlib'
import { named } from '../pack.mjs'

export function shelfIn(root) {
  const work = (id, name) => join(root, 'work', id, name)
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
    /** One list of numbers, worked out once. Null is kept too. */
    async numbers(id, name, Kind, make) {
      const path = work(id, name)
      if (!existsSync(path)) {
        const list = await make()
        put(path, list ? deflateRawSync(Buffer.from(list.buffer, list.byteOffset, list.byteLength), { level: 1 }) : Buffer.alloc(0))
        return list
      }
      const bytes = readFileSync(path)
      if (!bytes.length) return null
      const plain = inflateRawSync(bytes)
      return new Kind(plain.buffer.slice(plain.byteOffset, plain.byteOffset + plain.length))
    },
    async words(id, name, make) {
      const path = work(id, name)
      if (!existsSync(path)) put(path, deflateRawSync(await make(), { level: 6 }))
      return JSON.parse(inflateRawSync(readFileSync(path)))
    },
    note: (id, name, bytes) => put(work(id, name), bytes),
    has: (id, name) => existsSync(work(id, name)),
    /** A finished file by what it is, such as "petra-4-fine". */
    find,
    /** Puts a finished file in place of the one before it. */
    finish(file) {
      const { name, bytes } = named(file)
      const before = find(name.slice(0, -21))
      put(join(made, name), bytes)
      if (before && before !== join(made, name)) rmSync(before)
      return { name, bytes: bytes.length }
    },
  }
}
