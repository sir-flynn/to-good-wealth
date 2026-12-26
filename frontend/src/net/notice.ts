const KEY = 'tgw-notice'

/** Leaves the player a message to read once this page has reloaded. Throws if the tab cannot keep one. */
export const leaveNotice = (text: string) => sessionStorage.setItem(KEY, text)

/** The message left before a reload, if there is one. It is only ever handed over once. */
export function takeNotice(): string | null {
  try {
    const text = sessionStorage.getItem(KEY)
    sessionStorage.removeItem(KEY)
    return text
  } catch {
    return null
  }
}
