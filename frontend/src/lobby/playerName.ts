const KEY = 'tgw-name'

export const NAME_LENGTH = 20

export function rememberedName() {
  try {
    return localStorage.getItem(KEY) ?? ''
  } catch {
    return ''
  }
}

export function rememberName(name: string) {
  try {
    localStorage.setItem(KEY, name)
  } catch {
    // Private windows may refuse; the player simply types it again next time.
  }
}
