import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { vi } from 'vitest'

type Props = Record<string, unknown>
type Parent = Part | null

/** One tag, #id, .class and [attributes], as far as the interface asks. What a part stands in is looked at too: "a b". */
function fits(part: Part, selector: string): boolean {
  return selector.split(',').some((each) => {
    const steps = each.trim().split(/\s+(?![^[]*\])/)
    const one = (at: Part, step: string) => [...step.matchAll(/^[\w*]+|#[\w-]+|\.[\w-]+|\[[^\]]+\]/g)].every(([bit]) => {
      if (bit[0] === '#') return at.getAttribute('id') === bit.slice(1)
      if (bit[0] === '.') return (at.getAttribute('class') ?? '').split(' ').includes(bit.slice(1))
      const [, name, value] = /^\[([\w-]+)(?:=['"]?(.*?)['"]?)?\]$/.exec(bit) ?? []
      if (name) return value === undefined ? at.hasAttribute(name) : at.getAttribute(name) === value
      return bit === '*' || at.localName === bit
    })
    if (!one(part, steps.pop()!)) return false
    for (let at = part.parentNode; steps.length && at; at = at.parentNode) if (one(at, steps.at(-1)!)) steps.pop()
    return steps.length === 0
  })
}

/** As much of an element as React and the interface ask for. It is as large as the window, with nothing to scroll to, unless a test says otherwise. */
export class Part {
  childNodes: Part[] = []
  parentNode: Parent = null
  attributes = new Map<string, string>()
  style: Props = { setProperty(name: string, value: string) { this[name] = value }, removeProperty(name: string) { delete this[name] } }
  namespaceURI = 'http://www.w3.org/1999/xhtml'
  offsetHeight = 0
  clientWidth = globalThis.innerWidth ?? 0
  clientHeight = globalThis.innerHeight ?? 0
  scrollHeight = 0
  scrollTop = 0
  nodeValue: string | null = null
  constructor(public ownerDocument: TestPage, public localName: string, public nodeType = 1) {}
  get nodeName() { return this.nodeType === 3 ? '#text' : this.localName.toUpperCase() }
  get tagName() { return this.nodeName }
  get children() { return this.childNodes.filter(({ nodeType }) => nodeType === 1) }
  get parentElement() { return this.parentNode }
  get firstElementChild(): Parent { return this.children[0] ?? null }
  get firstChild(): Parent { return this.childNodes[0] ?? null }
  get lastChild(): Parent { return this.childNodes.at(-1) ?? null }
  get nextSibling(): Parent { const all = this.parentNode?.childNodes; return all?.[all.indexOf(this) + 1] ?? null }
  get isConnected(): boolean { return this === this.ownerDocument.body || Boolean(this.parentNode?.isConnected) }
  get textContent(): string { return this.nodeValue ?? this.childNodes.map(({ textContent }) => textContent).join('') }
  set textContent(words: string) { [...this.childNodes].forEach((child) => this.removeChild(child)); if (words) this.appendChild(this.ownerDocument.createTextNode(words)) }
  get dataset() { return Object.fromEntries([...this.attributes].flatMap(([name, value]) => (name.startsWith('data-') ? [[name.slice(5), value]] : []))) }
  getBoundingClientRect() { return { left: 0, top: 0, right: 0, bottom: 0, width: 0, height: 0 } }
  addEventListener() {}
  removeEventListener() {}
  getContext() { return null } // there is no graphics card, which is asked about where the maps are
  getAttribute(name: string) { return this.attributes.get(name) ?? null }
  hasAttribute(name: string) { return this.attributes.has(name) }
  setAttribute(name: string, value: string) { this.attributes.set(name, `${value}`) }
  removeAttribute(name: string) { this.attributes.delete(name) }
  appendChild(child: Part) { return this.insertBefore(child, null) }
  insertBefore(child: Part, next: Parent) {
    child.parentNode?.childNodes.splice(child.parentNode.childNodes.indexOf(child), 1)
    this.childNodes.splice(next ? this.childNodes.indexOf(next) : this.childNodes.length, 0, child)
    child.parentNode = this
    return child
  }
  removeChild(child: Part) {
    if (child.contains(this.ownerDocument.activeElement)) this.ownerDocument.activeElement = this.ownerDocument.body // as a browser does
    this.childNodes.splice(this.childNodes.indexOf(child), 1)
    child.parentNode = null
    return child
  }
  contains(other: Parent): boolean { return other === this || Boolean(other?.parentNode && this.contains(other.parentNode)) }
  closest(selector: string): Parent { return fits(this, selector) ? this : this.parentNode?.closest(selector) ?? null }
  querySelectorAll(selector: string): Part[] { return this.children.flatMap((child) => [...(fits(child, selector) ? [child] : []), ...child.querySelectorAll(selector)]) }
  querySelector(selector: string) { return this.querySelectorAll(selector)[0] ?? null }
  focus() { if (this.isConnected) this.ownerDocument.activeElement = this }
  blur() { this.ownerDocument.activeElement = this.ownerDocument.body }
  scrollTo(_: number, top: number) { this.scrollTop = top }
  /** A browser puts the focus on the first control there is, unless it is told otherwise. */
  showModal() { this.setAttribute('open', ''); this.querySelector('button')?.focus() }
  close() { this.removeAttribute('open') }
  /** What React was given for it, which stands in for the events of a real page. */
  get props(): Props { return (this as unknown as Record<string, Props>)[Object.keys(this).find((key) => key.startsWith('__reactProps'))!] }
  press() { flushSync(() => (this.props.onClick as (event: object) => void)({ target: this, currentTarget: this, detail: 1 })) }
}

class TestPage extends Part {
  body: Part
  documentElement: Part
  activeElement: Part
  defaultView = globalThis
  constructor() {
    super(null as never, '#document', 9)
    this.ownerDocument = this
    this.documentElement = this.appendChild(new Part(this, 'html'))
    this.activeElement = this.body = this.documentElement.appendChild(new Part(this, 'body'))
  }
  createElement(name: string) { return new Part(this, name) }
  createElementNS(_: string, name: string) { return new Part(this, name) }
  createTextNode(words: string) { return Object.assign(new Part(this, '#text', 3), { nodeValue: words }) }
  getElementById(id: string) { return this.body.querySelector(`#${id}`) ?? this.body.querySelectorAll('[id]').find((part) => part.getAttribute('id') === id) ?? null }
}

/** An observer that counts how often one is built, and that a test can have look again. */
function observer() {
  return class Watcher {
    static built = 0
    static all = new Set<Watcher>()
    watched = new Set<Part>()
    constructor(private look: () => void) { Watcher.built++; Watcher.all.add(this) }
    observe(part: Part) { this.watched.add(part) }
    disconnect() { this.watched.clear() }
    takeRecords() { return [] }
    static look() { for (const { watched, look } of Watcher.all) if (watched.size) look() }
  }
}

/** A page small enough to write down, for tests of what happens once something is there: where the focus goes, and what is scrolled or measured. */
export function openPage() {
  const page = new TestPage()
  const [sizes, changes] = [observer(), observer()]
  Object.assign(globalThis, { window: globalThis, document: page, HTMLIFrameElement: class {} }) // these stay, as React may still have something to finish after a test
  vi.stubGlobal('getComputedStyle', () => ({ paddingTop: '0', paddingBottom: '0', getPropertyValue: () => '0' }))
  for (const name of ['addEventListener', 'removeEventListener']) if (!(name in globalThis)) vi.stubGlobal(name, () => {})
  vi.stubGlobal('ResizeObserver', sizes)
  vi.stubGlobal('MutationObserver', changes)
  const root = createRoot(page.body.appendChild(new Part(page, 'div')) as unknown as HTMLElement)
  return {
    page, sizes, changes,
    /** Each is there, effects and all, when this returns. */
    render: (node: ReactNode) => flushSync(() => root.render(node)),
    find: (selector: string) => page.body.querySelector(selector),
    /** By the words of it or its name. */
    button: (name: string | RegExp) => page.body.querySelectorAll('button').find((one) => { const words = one.getAttribute('aria-label') ?? one.textContent; return typeof name === 'string' ? words === name : name.test(words) }) ?? null,
    unmount: () => flushSync(() => root.unmount()),
  }
}
