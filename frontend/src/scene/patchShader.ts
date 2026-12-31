/**
 * Puts something in place of a part of a shader that three.js supplies. A new release of three may rename the part, and then the change would
 * be lost without a sound, so the tests fail when it is not found. Somebody playing gets the shader as it is rather than no picture.
 */
export function patchShader(shader: string, part: string, instead: string): string {
  if (!shader.includes(part) && !import.meta.env.PROD) throw new Error(`The shader has no "${part}" to change`)
  return shader.replace(part, () => instead)
}

/** The same, but keeps the part and adds to it. */
export const addToShader = (shader: string, part: string, more: string) => patchShader(shader, part, `${part}\n${more}`)
