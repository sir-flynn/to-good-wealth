import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it } from 'vitest'
import { CHIP, needsReload } from './chip'
import { RELOAD_NOTE } from './copy'
import { LEVELS, type Quality } from './levels'
import { ReloadNote } from './ReloadNote'

const OTHERS = ['auto', ...LEVELS.filter(level => level !== 'ultra')] as const

it('needs a reload only when the choice goes into or out of Ultra', () => {
  expect(needsReload('ultra', 'default')).toBe(true)
  expect(needsReload('ultra', 'high-performance')).toBe(false)
  for (const chosen of OTHERS) {
    expect(needsReload(chosen, 'high-performance')).toBe(true)
    expect(needsReload(chosen, 'default')).toBe(false)
  }
})

it('says so under the chosen level, on a page that was opened on another', () => {
  const note = (level: Quality, chosen = true) => renderToStaticMarkup(<ReloadNote level={level} chosen={chosen} />)
  expect(CHIP).toBe('default')
  expect(note('ultra')).toContain(RELOAD_NOTE)
  expect(note('ultra', false)).not.toContain(RELOAD_NOTE)
  for (const level of OTHERS) expect(note(level)).not.toContain(RELOAD_NOTE)
})
