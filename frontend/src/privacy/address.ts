import { invitedRoom, roomPath } from '../net/invite'

const PATH = '/privacy'

export const onPrivacyPage = () => location.pathname.replace(/\/$/, '') === PATH

/** Both ways keep the room, so somebody with an invitation can read this and still join. */
export function privacyLink() {
  const code = invitedRoom()
  return code ? `${PATH}?room=${code}` : PATH
}
export const gameLink = () => roomPath(invitedRoom())
