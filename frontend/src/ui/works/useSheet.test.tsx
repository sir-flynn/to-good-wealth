import { useState } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, expect, it } from 'vitest'
import type { Holding } from '../../net/protocol'
import { useGame } from '../../net/store'
import { holding } from '../logic/testState'
import { useSheet } from './useSheet'

const flat = holding({ id: 'flat' })
const cafe = holding({ id: 'cafe' })

/** What is open after each step, when the flat's sheet is opened in the first. There is no page here, so the steps are taken while drawing. */
function openAfter(...steps: { things?: Holding[]; allowed?: boolean }[]) {
  const seen: (string | undefined)[] = []
  function Steps() {
    const [step, setStep] = useState(0)
    const { things = [flat, cafe], allowed = true } = steps[step - 1] ?? {}
    const { chosen, show } = useSheet(things, allowed)
    seen[step] = chosen?.id
    if (step === 0) show('flat')
    if (step < steps.length) setStep(step + 1)
    return null
  }
  renderToStaticMarkup(<Steps />)
  return seen.slice(1)
}

afterEach(() => useGame.setState({ error: null }))

it('stays open while it may be used', () => {
  expect(openAfter({}, {})).toEqual(['flat', 'flat'])
})

it('does not come back by itself once the turn has passed or the thing has been done', () => {
  expect(openAfter({}, { allowed: false }, {})).toEqual(['flat', undefined, undefined])
  expect(openAfter({}, { things: [cafe] }, {})).toEqual(['flat', undefined, undefined])
})

it('does not open with a refusal of something else', () => {
  useGame.setState({ error: 'Work on the flat was refused.' })
  openAfter({})
  expect(useGame.getState().error).toBeNull()
})
