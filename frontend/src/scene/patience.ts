import type { WebGLRenderer } from 'three'

type Card = Pick<WebGLRenderer, 'getContext' | 'properties'>

const LOOK_AGAIN_MS = 50

/** How long to wait for the graphics card to make one thing ready. Some say of a shader for ever that it is not, and late is better than never. */
export const PATIENCE_MS = 15_000

/** Says whether to go on waiting for the graphics card: not once it has given up, once nobody wants it any more, or after this long from now. */
export function patience(gl: Card, ms = PATIENCE_MS, wanted = () => true): () => boolean {
  const [until, { properties }] = [performance.now() + ms, gl]
  // three notes everything afresh for a card that has come back, which may have been gone for no longer than between two looks
  return () => wanted() && performance.now() < until && !gl.getContext().isContextLost() && gl.properties === properties
}

/** Waits for some work, but no longer than `goesOn` says. */
export async function whilePatient(work: Promise<unknown>, goesOn: () => boolean): Promise<void> {
  let over = false
  const done = work.finally(() => { over = true })
  const tire = async () => { while (!over && goesOn()) await new Promise((resolve) => setTimeout(resolve, LOOK_AGAIN_MS)) }
  await Promise.race([done, tire()])
}
