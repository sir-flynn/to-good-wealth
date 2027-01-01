import type { WebGLRenderer } from 'three'

/**
 * Three asks the graphics card for three reports on every shader, and for each one the page waits until the card has done all that it was given
 * before. They only say something when a shader has failed, so that is asked first, and then they are still read out in full.
 */
export function reportOnlyFailures(gl: Pick<WebGLRenderer, 'getContext'>) {
  const card = gl.getContext()
  const { getProgramInfoLog, getShaderInfoLog } = card
  let failed = false
  card.getProgramInfoLog = (program) => {
    failed = !card.getProgramParameter(program, card.LINK_STATUS)
    return failed ? getProgramInfoLog.call(card, program) : ''
  }
  card.getShaderInfoLog = (shader) => (failed ? getShaderInfoLog.call(card, shader) : '') // three asks about its two right after
}
