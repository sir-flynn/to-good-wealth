/** Made by tools/world/plugin.mjs from the files that are really there when the page is built. */
declare module 'virtual:world-files' {
  const files: import('./catalogue').Catalogue
  export default files
}

/** Whether there is a map of the whole world at each detail. All that the board has to know, so that without maps nothing is ever asked for. */
declare module 'virtual:world-there' {
  const there: Record<import('./pack').Detail, boolean>
  export default there
}
