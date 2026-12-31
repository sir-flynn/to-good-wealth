/** Made by tools/world/plugin.mjs from the files that are really there when the page is built. */
declare module 'virtual:world-files' {
  const files: import('./catalogue').Catalogue
  export default files
}

/** Whether there is a map of the whole world at each detail. All that the board has to know, so that without maps nothing is ever asked for. */
declare module 'virtual:world-there' {
  /** `trial` when all of the maps are of the invented land, as only in a page that is built to be tested. It adds the invented island, and changes nothing else. */
  const there: Record<import('./pack').Detail | 'trial', boolean>
  export default there
}
