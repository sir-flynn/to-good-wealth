const PARAM = 'room'
const CODE_LENGTH = 5

/** Upper case, and only what a code can contain, so pasted codes with spaces or dashes still work. */
export const tidyCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)

export const isWholeCode = (code: string) => code.length === CODE_LENGTH

export const invitedRoom = () => tidyCode(new URLSearchParams(location.search).get(PARAM) ?? '')

export const inviteLink = (code: string) => `${location.origin}${location.pathname}?${PARAM}=${code}`

/** Keeps the address bar shareable while in a room, and clean outside one. */
export function showRoom(code: string | null) {
  history.replaceState(null, '', code ? inviteLink(code) : location.pathname)
}
