const PATH = '/play/'
const OLD_PARAM = 'room' // links from before rooms had a path of their own
export const CODE_LENGTH = 5

/** Upper case, and only what a code can contain, so pasted codes with spaces or dashes still work. */
export const tidyCode = (raw: string) => raw.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, CODE_LENGTH)

export const isWholeCode = (code: string) => code.length === CODE_LENGTH

export function invitedRoom() {
  const { pathname, search } = location
  return tidyCode(pathname.startsWith(PATH) ? pathname.slice(PATH.length) : (new URLSearchParams(search).get(OLD_PARAM) ?? ''))
}

/** Where a room's page is, which comes from the release the room is played on. Without a room, the newest release's. */
export const roomPath = (code: string | null) => (code ? PATH + code : '/')

export const inviteLink = (code: string) => location.origin + roomPath(code)

/** Keeps the address bar shareable while in a room, and clean outside one. */
export const showRoom = (code: string | null) => history.replaceState(null, '', roomPath(code))
