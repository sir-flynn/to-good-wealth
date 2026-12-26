const KEY = 'tgw-reloads'
const PAUSE_MS = 60_000
const MOST_RELOADS = 2
const ASK_AGAIN_MS = 3_000
const ENTRY = /<script type="module"[^>]* src="([^"]+)"/

/** The entry script of the release the server has now, or null if there is no answer. */
async function latestEntry(): Promise<string | null> {
  try {
    const answer = await fetch('/', { cache: 'no-store' })
    return answer.ok ? ((await answer.text()).match(ENTRY)?.[1] ?? null) : null
  } catch {
    return null
  }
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
  location.reload()
  return true
}

/** Reloads only if the server has a newer release, whose files have replaced the ones this page asks for. */
export async function reloadIfReplaced(prepare?: () => boolean) {
  const latest = await latestEntry()
  const running = document.querySelector('script[type="module"][src]')?.getAttribute('src')
  if (latest && running && latest !== running) reload(latest, prepare)
}

/** Part of the page itself is missing, which only a reload can mend. Waits for the server, so as not to land on an error page. */
async function mend() {
  for (let pause = ASK_AGAIN_MS; ; pause = Math.min(pause * 2, PAUSE_MS)) {
    const latest = await latestEntry()
    if (latest && reload(latest)) return
    await new Promise((resolve) => setTimeout(resolve, pause))
  }
}

export const mendMissingParts = () => window.addEventListener('vite:preloadError', () => void mend(), { once: true })
