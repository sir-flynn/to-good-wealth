/**
 * Runs in the page before its own code. Counts what the graphics card is given, and notes who asks after a shader that is not ready, for which
 * the whole page would stand still, and who has one deleted before that, which makes the browser wait as well. With `shaderMs` it imitates a card that makes one shader after another and takes that long for each, so that
 * every machine finds the same: drawing on the processor cannot tell when a shader is ready. With `slowMs` it notes every call that took so long. With
 * `stuck` the card never says of one shader in so many that it is ready, whoever draws with it.
 */
export function watchMaking({ shaderMs, slowMs, stuck }) {
  const card = WebGL2RenderingContext.prototype
  const READY = 0x91b1
  Error.stackTraceLimit = 30
  const none = () => ({ shaders: 0, made: [], early: [], dropped: [], shapes: 0, shapeBytes: 0, pictures: 0, drawn: 0, beside: 0, stillMs: 0, pageMs: 0, slow: [] })
  const seen = window.making = {
    now: none(), since: 0,
    start() { seen.now = none(); drawnAt = seen.since = performance.now() },
    /** What there is to say by now. A picture that has stayed until now counts for as long as it has. */
    read() { return { ...seen.now, stillMs: Math.max(seen.now.stillMs, performance.now() - drawnAt), unready: waiting.size } },
  }
  let drawnAt = performance.now()

  const due = new WeakMap()
  const never = new WeakSet()
  let linked = 0
  if (shaderMs) {
    let free = 0
    const { linkProgram, getExtension, getProgramParameter, getSupportedExtensions } = card
    const wait = (program) => { while (performance.now() < (due.get(program) ?? 0)); }
    card.linkProgram = function (program) {
      linkProgram.call(this, program)
      free = Math.max(free, performance.now()) + shaderMs
      due.set(program, free)
      if (stuck && ++linked % stuck === 0) never.add(program)
    }
    card.getSupportedExtensions = function () { return [...new Set([...getSupportedExtensions.call(this), 'KHR_parallel_shader_compile'])] }
    card.getExtension = function (name) { return name === 'KHR_parallel_shader_compile' ? { COMPLETION_STATUS_KHR: READY } : getExtension.call(this, name) }
    card.getProgramParameter = function (program, what) {
      if (what === READY) return !never.has(program) && performance.now() >= (due.get(program) ?? 0)
      wait(program)
      return getProgramParameter.call(this, program, what)
    }
    for (const name of ['getProgramInfoLog', 'useProgram']) {
      const real = card[name]
      card[name] = function (program) {
        if (program) wait(program)
        return real.call(this, program)
      }
    }
  }

  /** What each shader calls itself, for whoever has to find it. */
  const sources = new WeakMap()
  const names = new WeakMap()
  const waiting = new Set()
  const drawnTo = new WeakMap()
  const before = (name, note) => {
    const real = card[name]
    card[name] = function (...given) {
      note(this, ...given)
      return real.apply(this, given)
    }
  }
  before('shaderSource', (_, shader, source) => sources.set(shader, source))
  before('attachShader', (_, program, shader) => {
    const source = sources.get(shader) ?? ''
    if (source.includes('gl_Position')) return
    const uniforms = [...source.matchAll(/^\s*uniform \w+ ([\w, ]+)/gm)].map(([, name]) => name)
    names.set(program, `${/#define SHADER_TYPE (\S+)/.exec(source)?.[1] ?? 'Shader'} ${/#define SHADER_NAME (\S+)/.exec(source)?.[1] ?? ''} with ${uniforms.slice(-4).join(', ')}`)
  })
  before('linkProgram', (_, program) => {
    seen.now.shaders++
    seen.now.made.push(names.get(program))
    waiting.add(program)
  })
  const ask = card.getProgramParameter
  const note = (list, program) => list.push(`${document.querySelector("[data-level]")?.dataset.level} ${names.get(program)}, asked for by ${new Error().stack.split('\n').slice(4, 19).map((line) => line.trim().split(' ')[1]).join(' < ')}`)
  const early = (program) => { if (program && waiting.delete(program) && !never.has(program)) note(seen.now.early, program) }
  before('deleteProgram', (_, program) => { if (program && waiting.delete(program) && !never.has(program)) note(seen.now.dropped, program) })
  card.getProgramParameter = function (program, what) {
    if (what !== READY) early(program)
    const answer = ask.call(this, program, what)
    if (what === READY && answer) waiting.delete(program)
    return answer
  }
  before('getProgramInfoLog', (_, program) => early(program))
  before('useProgram', (_, program) => early(program))
  before('bufferData', (_, _target, what) => {
    seen.now.shapes++
    seen.now.shapeBytes += typeof what === 'number' ? what : (what?.byteLength ?? 0)
  })
  for (const name of ['texImage2D', 'texStorage2D']) before(name, () => { seen.now.pictures++ })
  before('bindFramebuffer', (context, target, buffer) => { if (target !== context.READ_FRAMEBUFFER) drawnTo.set(context, buffer) })

  if (slowMs) {
    let program = null
    before('useProgram', (_, next) => { program = next })
    for (const [name, { value }] of Object.entries(Object.getOwnPropertyDescriptors(card))) {
      if (typeof value !== 'function' || name === 'constructor') continue
      card[name] = function (...given) {
        const began = performance.now()
        const answer = value.apply(this, given)
        const took = performance.now() - began
        if (took >= slowMs) {
          const about = names.get(given[0]) ?? (name.startsWith('draw') || name.startsWith('uniform') ? names.get(program) : given.filter((each) => typeof each !== 'object').join().slice(0, 60))
          seen.now.slow.push(`${Math.round(began - seen.since)} ms: ${name} (${about}) took ${Math.round(took)} ms, asked for by ${new Error().stack.split('\n').slice(2, 14).map((line) => line.trim().split(' ')[1]).join(' < ')}`)
        }
        return answer
      }
    }
  }

  // The canvas is drawn to many times for one picture, so it counts once for each turn of the page.
  let counted = false
  const drew = (context) => {
    if (drawnTo.get(context) || counted || !context.canvas.closest?.('[role=img]')) return
    counted = true
    queueMicrotask(() => { counted = false })
    const now = performance.now()
    seen.now.stillMs = Math.max(seen.now.stillMs, now - drawnAt)
    seen.now.drawn++
    if (waiting.size) seen.now.beside++ // while the card was still making a shader
    drawnAt = now
  }
  for (const name of ['drawArrays', 'drawElements', 'drawArraysInstanced', 'drawElementsInstanced']) before(name, drew)

  // A press waits for no more than the task in hand, so the longest one says how long it would have waited at the worst.
  new PerformanceObserver((list) => {
    for (const { startTime, duration } of list.getEntries()) if (startTime >= seen.since) seen.now.pageMs = Math.max(seen.now.pageMs, duration)
  }).observe({ entryTypes: ['longtask'] })
}
