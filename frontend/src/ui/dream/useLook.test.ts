import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { director } from '../../scene/camera/director'
import { callOff, hasCome, showable } from '../../scene/store'
import { mount } from '../logic/testMount'
import { useLook } from './useLook'

let there: boolean
const gone = vi.fn()
const use = () => {
  const page = mount(() => useLook('lake-cabin', 'See your dream', gone))
  page.render({})
  return page
}
beforeEach(() => { showable.current = () => there })
afterEach(() => { callOff(); director.leave('dream'); showable.current = null; gone.mockClear() })

it('goes at once to a dream that stands, and leads back from there', () => {
  there = true
  const page = use()
  page.now().press()
  expect(gone).toHaveBeenCalledOnce()
  expect(page.render({}).words).toBe('Back to the board')
  page.unmount()
})

it('says that the model is coming, and puts the sheet away only once the camera has set off', () => {
  there = false
  const page = use()
  page.now().press()
  expect(page.render({})).toMatchObject({ coming: true, words: 'The model is coming' })
  expect(gone).not.toHaveBeenCalled()
  hasCome()
  page.render({})
  expect(gone).toHaveBeenCalledOnce()
  page.unmount()
})

it('does not take somebody there who has put the sheet away meanwhile', () => {
  there = false
  const page = use()
  page.now().press()
  page.render({})
  page.unmount()
  hasCome()
  expect(director.visit).toBeNull()
})

it('still takes somebody there who has closed what does not close by itself, to see the board', () => {
  there = false
  const page = mount(() => useLook('lake-cabin', 'Go and look'))
  page.render({})
  page.now().press()
  page.render({})
  page.unmount()
  hasCome()
  expect(director.visit?.subject).toMatchObject({ kind: 'dream', dreamId: 'lake-cabin' })
})

it('leaves the sheet where it is for somebody who thinks better of it', () => {
  there = false
  const page = use()
  page.now().press()
  page.render({})
  page.now().press()
  expect(page.render({}).words).toBe('See your dream')
  expect(gone).not.toHaveBeenCalled()
  page.unmount()
})
