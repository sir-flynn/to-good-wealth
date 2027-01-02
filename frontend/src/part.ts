import { type ComponentProps, createElement, type ElementType, type FC, lazy, useState } from 'react'
import { mendPage } from './newRelease'

interface Options {
  /** Nobody can play without it, and only a reload can have a browser ask for it again. For anything else there are words, and a button. */
  needed?: boolean
}

/** A part of the page that is a download of its own. Fetched beforehand it is drawn at once, where `lazy` alone would leave a gap for a moment even then. */
export function partOf<Name extends string, Part extends ElementType>(fetchIt: () => Promise<Record<Name, Part>>, name: Name, { needed = false }: Options = {}) {
  type Drawn = FC<ComponentProps<Part>>
  let had: Drawn | undefined
  const get = () => fetchIt().then((module) => (had = module[name] as unknown as Drawn))
  const Late = lazy(() => get().then((part) => ({ default: part as FC }), (error: unknown) => {
    if (needed) void mendPage()
    throw error
  })) as unknown as Drawn
  const Shown: Drawn = (props) => {
    const [Kept] = useState(() => had ?? Late) // the same for as long as it is there, or it would begin again
    return createElement(Kept, props)
  }
  /** Before it is wanted. If it cannot be had now, it is asked for again when it is. */
  return Object.assign(Shown, { fetch: () => get().then(() => {}, () => {}) })
}
