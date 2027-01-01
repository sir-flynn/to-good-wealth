const KEY = 'tgw-frame'

/** Keeps what `?frame=table` in the address asks for, and `?frame=old` takes back, as the address changes once a game is open. */
export function noteFrame(search = location.search) {
  const asked = new URLSearchParams(search).get('frame')
  try {
    if (asked === 'table') localStorage.setItem(KEY, asked)
    else if (asked) localStorage.removeItem(KEY)
  } catch { /* a browser that keeps nothing has the old frame */ }
}

/** Whether this browser has asked for the table in place of the old frame, while both are there. */
export function wantsTable(): boolean {
  try { return localStorage.getItem(KEY) === 'table' } catch { return false }
}
