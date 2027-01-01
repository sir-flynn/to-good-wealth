import { useLayoutEffect, useRef } from 'react'
import { useBoard } from '../../scene/store'
import { clearBeside } from './aside'
import type { Box } from './places'
import { usePlaces } from './usePlaces'

const STEP = 20 // coarse, so that a line of text more or less does not move the camera

/** Tells the camera every edge that the table covers, and whatever else of the page stands over the board where there is room. */
export function Cover({ aside, high, news }: { aside: Box | null; high: number; news: number }) {
  const ref = useRef<HTMLSpanElement>(null)
  const { places, width, height } = usePlaces()
  const { form, at } = places
  const clear = clearBeside(places, width, height, aside, high, news)
  const { top, right, left } = clear
  const bottom = form === 'upright' && (at.card || high) ? Math.min(height - 56, Math.ceil(clear.bottom / STEP) * STEP) : clear.bottom // the one card that is measured
  useLayoutEffect(() => {
    const inner = ref.current?.closest('main')?.getBoundingClientRect()
    const safe = inner ? { top: inner.top, left: inner.left, right: innerWidth - inner.right, bottom: innerHeight - inner.bottom } : { top: 0, left: 0, right: 0, bottom: 0 }
    const cover = { top: top + safe.top, right: right + safe.right, bottom: bottom + safe.bottom, left: left + safe.left, whole: true }
    useBoard.setState({ cover, covered: form === 'upright' ? cover.bottom : cover.right }) // the second for a still picture, which stands beside a card
  }, [top, right, bottom, left, form, width, height])

  // the offers of a journey keep clear by these, as they do of the old frame
  useLayoutEffect(() => {
    const { style } = document.documentElement
    style.setProperty('--lines', `${top}px`)
    style.setProperty('--town-bar', `${form === 'upright' ? 0 : bottom + (form === 'laptop' ? 40 : 0)}px`)
  }, [top, bottom, form])
  useLayoutEffect(() => () => {
    useBoard.setState({ cover: null, covered: null })
    for (const name of ['--lines', '--town-bar']) document.documentElement.style.removeProperty(name)
  }, [])
  return <span ref={ref} hidden />
}
