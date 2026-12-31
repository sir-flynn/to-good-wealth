/** What to fetch, and how large it must be. `afresh` when whatever the browser kept of it was no good. */
export interface Wanted { url: string; bytes: number; afresh: boolean }

/** A slow connection is waited for. One that has sent nothing for this long has died. */
export const SILENT_MS = 30_000

/** Fetches one file. It never keeps more than was promised, whatever is sent, and never waits for ever. */
export async function fetchFile({ url, bytes, afresh }: Wanted, signal: AbortSignal): Promise<Uint8Array<ArrayBuffer>> {
  const silent = new AbortController()
  let timer: ReturnType<typeof setTimeout> | undefined
  /** Gives up once nothing has come for too long. */
  const heard = () => {
    clearTimeout(timer)
    timer = setTimeout(() => silent.abort(new Error('The map stopped coming')), SILENT_MS)
  }
  heard()
  try {
    const answer = await fetch(url, { signal: AbortSignal.any([signal, silent.signal]), cache: afresh ? 'reload' : 'default' })
    if (!answer.ok || !answer.body) throw new Error(`The map could not be fetched: ${answer.status}`)
    const file = new Uint8Array(bytes)
    const reader = answer.body.getReader()
    let at = 0
    for (;;) {
      heard()
      const { done, value } = await reader.read()
      if (done) break
      if (at + value.length > bytes) {
        await reader.cancel().catch(() => {})
        throw new Error('The map is larger than it should be')
      }
      file.set(value, at)
      at += value.length
    }
    if (at !== bytes) throw new Error('The map is cut short')
    return file
  } finally {
    clearTimeout(timer)
  }
}
