/** Runs in the page before its own code. Counts what is sent to the graphics card in each picture, and notes when the first one is drawn. */
export function watchDrawing() {
  const seen = { first: 0, pictures: [] }
  window.drawing = seen
  const gl = WebGL2RenderingContext.prototype
  const bound = new WeakMap() // what each context draws to; nothing means the canvas
  let now = { triangles: 0, calls: 0 }

  const wrap = (name, note) => {
    const real = gl[name]
    gl[name] = function (...args) {
      note(this, ...args)
      return real.apply(this, args)
    }
  }
  const drawn = (context, mode, count, times = 1) => {
    now.calls++
    if (mode === context.TRIANGLES) now.triangles += (count / 3) * times
    // Until its shaders are ready the board draws only light maps, and those never go to the canvas.
    if (!bound.get(context) && !seen.first) seen.first = performance.now()
  }
  wrap('bindFramebuffer', (context, target, buffer) => { if (target !== context.READ_FRAMEBUFFER) bound.set(context, buffer) })
  wrap('drawElements', (context, mode, count) => drawn(context, mode, count))
  wrap('drawArrays', (context, mode, _, count) => drawn(context, mode, count))
  wrap('drawElementsInstanced', (context, mode, count, _type, _from, times) => drawn(context, mode, count, times))
  wrap('drawArraysInstanced', (context, mode, _, count, times) => drawn(context, mode, count, times))

  const next = () => {
    requestAnimationFrame(next)
    if (!now.calls) return
    seen.pictures.push(now)
    if (seen.pictures.length > 300) seen.pictures.shift()
    now = { triangles: 0, calls: 0 }
  }
  requestAnimationFrame(next)
}
