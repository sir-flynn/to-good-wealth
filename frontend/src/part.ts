import { type ComponentProps, createElement, type ElementType, type FC, lazy, useState } from 'react'
import { notYetMissing } from './newRelease'

/** A part of the page that is a download of its own. Fetched beforehand it is drawn at once, where `lazy` alone would leave a gap for a moment even then. */
export function partOf<Name extends string, Part extends ElementType>(fetchIt: () => Promise<Record<Name, Part>>, name: Name) {
  type Drawn = FC<ComponentProps<Part>>
  let had: Drawn | undefined
  let wanted = false
  const get = () => fetchIt().then((module) => (had = module[name] as unknown as Drawn))
  const Late = lazy(() => {
    wanted = true
    return get().then((part) => ({ default: part as FC }))
  }) as unknown as Drawn
  const Shown: Drawn = (props) => {
    const [Kept] = useState(() => had ?? Late) // the same for as long as it is there, or it would begin again
    return createElement(Kept, props)
  }
  /** Before it is wanted. If it cannot be had now, it is asked for again when it is. */
  return Object.assign(Shown, { fetch: () => get().then(() => {}, (error: unknown) => { if (!wanted) notYetMissing(error) }) })
}
