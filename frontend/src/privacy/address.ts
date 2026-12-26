const PATH = '/privacy'

export const onPrivacyPage = () => location.pathname.replace(/\/$/, '') === PATH

/** Both ways keep the query, so somebody with an invitation can read this and still join. */
export const privacyLink = () => PATH + location.search
export const gameLink = () => `/${location.search}`
