import { inviteLink } from '../net/invite'

/** The old way of copying, which still works on plain http, such as a game shared over a home network. */
function copyBySelecting(text: string): boolean {
  const field = document.createElement('textarea')
  field.value = text
  field.style.cssText = 'position: fixed; opacity: 0'
  document.body.append(field)
  const before = document.activeElement
  field.select()
  const copied = document.execCommand('copy')
  field.remove()
  if (before instanceof HTMLElement) before.focus()
  return copied
}

/** Copies an invite. False when the browser refuses. */
export async function copyInvite(code: string): Promise<boolean> {
  const link = inviteLink(code)
  try {
    await navigator.clipboard.writeText(link)
    return true
  } catch {
    return copyBySelecting(link)
  }
}
