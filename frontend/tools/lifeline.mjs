// A connection that can be cut: it stands between the browser and the server, since no browser's own "offline" closes an open WebSocket in the same way.
import { once } from 'node:events'
import { connect, createServer } from 'node:net'

/** Passes everything on to the server at `target`, until it is cut. */
export async function lifeline(target) {
  const { hostname, port } = new URL(target)
  const links = new Set()
  let down = false
  const front = createServer((near) => {
    if (down) return near.destroy()
    const far = connect(Number(port), hostname)
    for (const [end, other] of [[near, far], [far, near]]) {
      links.add(end)
      end.on('error', () => {}) // a browser that leaves in the middle of something
      end.on('close', () => {
        links.delete(end)
        other.destroy()
      })
    }
    near.pipe(far).pipe(near)
  })
  await once(front.listen(0, 'localhost'), 'listening')
  const cut = () => {
    down = true
    for (const link of links) link.destroy()
  }
  return {
    url: `http://localhost:${front.address().port}/`,
    cut,
    mend: () => { down = false },
    close: () => {
      cut()
      front.close()
    },
  }
}
