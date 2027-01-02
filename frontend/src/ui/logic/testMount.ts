import { createElement } from 'react'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const ignore = { addEventListener() {}, removeEventListener() {} }

/**
 * Keeps something that uses hooks on screen while a test takes it from one render to the next, which rendering to a string cannot do. There
 * is no page here, only as much of one as React asks for, so what it returns is all there is to look at.
 */
export function mount<Props extends object, Out>(use: (props: Props) => Out) {
  const page = { ...ignore, nodeType: 9, activeElement: null, body: null, querySelector: () => null }
  Object.assign(globalThis, { window: globalThis, document: page, HTMLIFrameElement: class {} })
  const root = createRoot({ ...ignore, nodeType: 1, tagName: 'DIV', namespaceURI: 'http://www.w3.org/1999/xhtml', ownerDocument: page } as unknown as HTMLElement)
  let out: Out
  const Probe = (props: Props) => {
    out = use(props)
    return null
  }
  return {
    /** What it returned last, which may be since the render that was asked for. */
    now: () => out,
    render(props: Props): Out {
      flushSync(() => root.render(createElement(Probe, props)))
      return out
    },
    unmount: () => flushSync(() => root.unmount()),
  }
}
