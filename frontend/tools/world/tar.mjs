// A plain tar file of plain files, written and read here so that nothing else can be in one: no links, no folders above, no surprises.
const BLOCK = 512
const PLAIN = /^[A-Za-z0-9][A-Za-z0-9.-]{0,98}$/ // no slash, so nothing can be written outside its folder

const octal = (value, digits) => `${value.toString(8).padStart(digits - 1, '0')}\0`

function sum(header) {
  let total = 0
  for (let i = 0; i < BLOCK; i++) total += i >= 148 && i < 156 ? 32 : header[i]
  return total
}

/** Always the same bytes for the same files: no times, no owners. */
export function writeTar(files) {
  const pieces = []
  for (const { name, bytes } of files) {
    if (!PLAIN.test(name)) throw new Error(`"${name}" is no name for a file in an archive`)
    const header = Buffer.alloc(BLOCK)
    header.write(name, 0)
    for (const [text, at] of [[octal(0o644, 8), 100], [octal(0, 8), 108], [octal(0, 8), 116], [octal(bytes.length, 12), 124], [octal(0, 12), 136], ['0', 156], ['ustar\0' + '00', 257]]) header.write(text, at, 'latin1')
    header.write(`${sum(header).toString(8).padStart(6, '0')}\0 `, 148, 'latin1')
    pieces.push(header, bytes, Buffer.alloc((BLOCK - (bytes.length % BLOCK)) % BLOCK))
  }
  return Buffer.concat([...pieces, Buffer.alloc(BLOCK * 2)])
}

const number = (header, at, digits) => {
  const text = header.toString('latin1', at, at + digits).replace(/[\0 ]+$/, '')
  if (!/^[0-7]+$/.test(text)) throw new Error('The archive holds a number that cannot be read')
  return Number.parseInt(text, 8)
}
const text = (header, at, most) => header.toString('latin1', at, at + most).split('\0')[0]

/** What an archive holds. Refuses it whole for a single thing that is not a plain file with a plain name. */
export function readTar(tar) {
  const files = []
  const seen = new Set()
  for (let at = 0; ; ) {
    if (at + BLOCK > tar.length) throw new Error('The archive is cut short')
    const header = tar.subarray(at, at + BLOCK)
    if (header.every((byte) => byte === 0)) break
    if (number(header, 148, 8) !== sum(header)) throw new Error('The archive is damaged')
    const name = text(header, 345, 155) ? `${text(header, 345, 155)}/${text(header, 0, 100)}` : text(header, 0, 100)
    const type = String.fromCharCode(header[156])
    if (type !== '0' && type !== '\0') throw new Error(`The archive holds "${name}", which is not a plain file`)
    if (!PLAIN.test(name)) throw new Error(`The archive holds a file with the name "${name}"`)
    if (seen.has(name.toLowerCase())) throw new Error(`The archive holds "${name}" twice`)
    seen.add(name.toLowerCase()) // Windows takes a.bin and A.bin for one file
    const size = number(header, 124, 12)
    const from = at + BLOCK
    if (from + size > tar.length) throw new Error('The archive is cut short')
    files.push({ name, bytes: tar.subarray(from, from + size) })
    at = from + Math.ceil(size / BLOCK) * BLOCK
  }
  if (!writeTar(files).equals(tar)) throw new Error('The archive holds something beside its files') // after its end, or in the gaps
  return files
}
