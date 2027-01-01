/** Pictures that are not counted, in which things are still arriving and the graphics card wakes up, and then how many are. */
const [SKIPPED, COUNTED] = [6, 9]

/** What the browser offers to ask how long the graphics card took. Not all of them do. */
interface Timer { TIME_ELAPSED_EXT: number; GPU_DISJOINT_EXT: number }

/**
 * Finds out how long the graphics card takes for a picture, without waiting for it. Time between pictures says nothing about that while the
 * board rests and is drawn slowly on purpose, as it does behind the first page.
 */
export class CardTime {
  private readonly timer: Timer | null
  private readonly asked: WebGLQuery[] = []
  private readonly took: number[] = []
  private drawn = 0
  private open = false

  constructor(private readonly gl: WebGL2RenderingContext) {
    this.timer = gl.getExtension('EXT_disjoint_timer_query_webgl2') as Timer | null
  }

  /** Nothing more will be found out. */
  get over() { return !this.timer || this.took.length >= COUNTED }

  /** Around each picture. */
  begin() {
    const { gl, timer } = this
    if (!timer || this.drawn++ < SKIPPED || this.took.length + this.asked.length >= COUNTED) return
    const query = gl.createQuery()
    if (!query) return
    gl.beginQuery(timer.TIME_ELAPSED_EXT, query)
    this.asked.push(query)
    this.open = true
  }

  end() {
    if (!this.open || !this.timer) return
    this.gl.endQuery(this.timer.TIME_ELAPSED_EXT)
    this.open = false
  }

  /** The middle one of all the times, in milliseconds, once it is known, or null. */
  read(): number | null {
    const { gl, timer, asked, took } = this
    if (!timer) return null
    while (asked.length > Number(this.open) && gl.getQueryParameter(asked[0], gl.QUERY_RESULT_AVAILABLE)) {
      const query = asked.shift()!
      const ms = Number(gl.getQueryParameter(query, gl.QUERY_RESULT)) / 1e6
      gl.deleteQuery(query)
      // something else had the card in between, and then the number means nothing
      if (gl.getParameter(timer.GPU_DISJOINT_EXT)) this.drawn = 0
      else took.push(ms)
    }
    if (took.length < COUNTED) return null
    return took.toSorted((a, b) => a - b)[Math.floor(COUNTED / 2)]
  }

  stop() {
    this.end()
    for (const query of this.asked.splice(0)) this.gl.deleteQuery(query)
  }
}

/** Whoever wants to know at present. */
export const cardTime: { now: CardTime | null } = { now: null }
