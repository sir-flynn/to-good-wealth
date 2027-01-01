const KEY = 'tgw-reloads'
const PAUSE_MS = 60_000
const MOST_RELOADS = 2
const ASK_AGAIN_MS = 3_000
const GO_AHEAD_MS = 3_000
const ENTRY = /<script type="module"[^>]* src="([^"]+)"/

let reloading = false

/** True once this page is on its way out, though it runs on until the next one arrives. */
export const isReloading = () => reloading

function goAgain() {
  reloading = true
  location.reload()
}

/**
 * The entry script of the page served at an address, or null if there is no answer. Two releases can be open at once, and a
 * room's address gets the page of the release it is played on, so unless told otherwise this asks about the one we are at.
 */
async function latestEntry(path = location.pathname): Promise<string | null> {
  try {
    const answer = await fetch(path, { cache: 'no-store' })
    return answer.ok ? ((await answer.text()).match(ENTRY)?.[1] ?? null) : null
  } catch {
    return null
  }
}

const runningEntry = () => document.querySelector('script[type="module"][src]')?.getAttribute('src')

/** The entry script of the page at an address, if it is not the page running now. A server slow to answer is not waited for. */
export async function otherPageAt(path: string): Promise<string | null> {
  const latest = await Promise.race([latestEntry(path), new Promise<null>((resolve) => setTimeout(resolve, GO_AHEAD_MS, null))])
  const running = runningEntry()
  return latest && running && latest !== running ? latest : null
}

/** How often this tab has reloaded for the release on offer. A newer one starts the count again. */
function pastReloads(entry: string): { entry: string; times: number; at: number } {
  const past = JSON.parse(sessionStorage.getItem(KEY) ?? 'null') as ReturnType<typeof pastReloads> | null
  return past?.entry === entry ? past : { entry, times: 0, at: past?.at ?? 0 }
}

/**
 * Reloads to fetch the release on offer, which keeps the player's seat. Never twice in a minute, and only twice for one
 * release: if that has not mended the page, more will not. The page has its say just before it goes, and can refuse.
 * False if it is worth asking again later.
 */
function reload(entry: string, prepare: () => boolean = () => true): boolean {
  try {
    const past = pastReloads(entry)
    if (past.times >= MOST_RELOADS || Date.now() - past.at < PAUSE_MS) return false
    if (!prepare()) return false
    sessionStorage.setItem(KEY, JSON.stringify({ entry, times: past.times + 1, at: Date.now() }))
  } catch {
    return true // nothing to count with, so leave the page as it is
  }
  goAgain()
  return true
}

/**
 * Reloads because the player is going somewhere that another page is needed for, however recent the last reload was. The
 * caller sees to it that this ends. The time is noted, so that a reload nobody asked for does not follow on its heels.
 */
export function reloadOnPurpose(entry: string | null) {
  try {
    if (entry) sessionStorage.setItem(KEY, JSON.stringify({ ...pastReloads(entry), at: Date.now() }))
  } catch {
    // Nothing to do: only the other kind of reload needs it.
  }
  goAgain()
}

/** Reloads only if this address has another page by now, from the release that the server there runs. */
export async function reloadIfReplaced(prepare?: () => boolean) {
  const latest = await latestEntry()
  const running = runningEntry()
  if (latest && running && latest !== running) reload(latest, prepare)
}

const nothingOpen = () => !document.querySelector('dialog[open]')

/** Part of the page itself is missing, which only a reload can mend. Waits for the server, so as not to land on an error page, and for whoever is reading a sheet. */
async function mend() {
  for (let pause = ASK_AGAIN_MS; ; pause = Math.min(pause * 2, PAUSE_MS)) {
    const latest = await latestEntry()
    if (latest && reload(latest, nothingOpen)) return
    await new Promise((resolve) => setTimeout(resolve, pause))
  }
}

export const mendMissingParts = () => window.addEventListener('vite:preloadError', () => void mend(), { once: true })
