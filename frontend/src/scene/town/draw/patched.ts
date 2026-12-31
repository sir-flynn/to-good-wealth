/**
 * Changes a shader of three.js by putting new text in place of old. If an update of three.js has changed or doubled what was there, this says
 * so in development and in tests, where drawing on would give a town with something quietly wrong with it. A player gets the town as it is.
 */
export function patched(shader: string, changes: readonly (readonly [was: string, is: string])[]): string {
  return changes.reduce((text, [was, is]) => {
    const parts = text.split(was)
    if (parts.length !== 2 && import.meta.env.DEV) throw new Error(`three.js has ${parts.length - 1} of "${was}", where the towns change one`)
    return parts.length > 1 ? `${parts[0]}${is}${parts.slice(1).join(was)}` : text
  }, shader)
}
