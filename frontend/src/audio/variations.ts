/** Picks among takes of the same cue at random, never the same one twice running. */
export class Variations {
  private readonly last = new Map<string, number>()

  constructor(private readonly random: () => number = Math.random) {}

  pick(id: string, count: number): number {
    if (count < 2) return 0
    const previous = this.last.get(id)
    let index = Math.floor(this.random() * (previous === undefined ? count : count - 1))
    if (previous !== undefined && index >= previous) index += 1
    this.last.set(id, index)
    return index
  }
}
