// The smallest thing that writes a picture file: dots of red, green and blue in, a PNG out.
import { deflateSync } from 'node:zlib'

const table = Uint32Array.from({ length: 256 }, (_, n) => {
  let c = n
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
  return c >>> 0
})
function chunk(name, data) {
  const body = Buffer.concat([Buffer.from(name), data])
  let sum = 0xffffffff
  for (const byte of body) sum = table[(sum ^ byte) & 255] ^ (sum >>> 8)
  const [size, check] = [Buffer.alloc(4), Buffer.alloc(4)]
  size.writeUInt32BE(data.length)
  check.writeUInt32BE((sum ^ 0xffffffff) >>> 0)
  return Buffer.concat([size, body, check])
}

export function png({ wide, tall, dots }) {
  const lines = Buffer.alloc((wide * 3 + 1) * tall)
  for (let j = 0; j < tall; j++) lines.set(dots.subarray(j * wide * 3, (j + 1) * wide * 3), j * (wide * 3 + 1) + 1)
  const head = Buffer.alloc(13)
  head.writeUInt32BE(wide, 0)
  head.writeUInt32BE(tall, 4)
  head.set([8, 2, 0, 0, 0], 8)
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', head), chunk('IDAT', deflateSync(lines)), chunk('IEND', Buffer.alloc(0))])
}
