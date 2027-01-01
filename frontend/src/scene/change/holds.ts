interface Disposable { dispose(): void }

/**
 * Keeps things on the graphics card that somebody may let go of too soon, such as the materials of a level that is still drawn while the
 * next is made ready. Who asks for one to go is answered when the hold ends.
 */
export class Holds {
  private readonly held = new Map<Disposable, { asked: boolean; own?: PropertyDescriptor }>()

  keep(thing: Disposable) {
    if (this.held.has(thing)) return
    const hold = { asked: false, own: Object.getOwnPropertyDescriptor(thing, 'dispose') }
    this.held.set(thing, hold)
    Object.defineProperty(thing, 'dispose', { configurable: true, writable: true, enumerable: false, value: () => { hold.asked = true } })
  }

  /** Lets go of whatever was asked for, except what is in use again. */
  end(inUse: (thing: object) => boolean = () => false) {
    const all = [...this.held]
    this.held.clear()
    for (const [thing, { own }] of all) {
      if (own) Object.defineProperty(thing, 'dispose', own)
      else Reflect.deleteProperty(thing, 'dispose')
    }
    for (const [thing, { asked }] of all) if (asked && !inUse(thing)) thing.dispose()
  }
}
