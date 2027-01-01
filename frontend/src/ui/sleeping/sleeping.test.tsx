import type { ReactNode } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { expect, it, vi } from 'vitest'
import type { HomeQuestion, Sleeping } from '../../net/protocol'
import { HowToPlay } from '../help/HowToPlay'
import { card } from '../logic/testState'
import { Away } from './SleepingNews'
import { SleepingStage } from './SleepingStage'

vi.hoisted(() => {
  globalThis.matchMedia = (() => ({ matches: false, addEventListener() {}, removeEventListener() {} })) as unknown as typeof matchMedia
})

const words = (node: ReactNode) => renderToStaticMarkup(node).replace(/<[^>]+>/g, ' ').replace(/&#x27;/g, "'").replace(/\s+/g, ' ').replace(/ ([,.:])/g, '$1').trim()
const idle = { act: () => {}, busy: false }
const question: HomeQuestion = { title: 'The sums do not work', body: 'Your home costs £440 a month.', answers: ['Ask for help first', 'Sleep in the car for a while', 'Stay where you are'], costs: [0, 0, 0], notes: ['A free adviser.', 'Saves £440 a month.', 'Nothing changes.'] }
const sleeping: Sleeping = { inCar: true, home: 440, costs: 180, goHome: 250, paydays: 2, left: 1, saved: 520, cost: 152 }

it('asks in private, with what each answer means and real help beside it', () => {
  const page = words(<SleepingStage question={question} card={card({})} waiting {...idle} />)
  for (const part of ['The sums do not work', 'Only you can see this.', 'If this is happening to you', 'Ask for help first. A free adviser.', 'Stay where you are. Nothing changes.']) expect(page).toContain(part)
  expect(page).not.toContain('Carry on')
})

it('says what follows from the answer', () => {
  const outcome = { chosen: 0, result: '' as const, text: 'You have an appointment.' }
  const page = words(<SleepingStage question={{ ...question, outcome }} card={card({})} waiting {...idle} />)
  expect(page).toContain('You chose: ask for help first. You have an appointment.')
  expect(page).toContain('Carry on')
})

it('says how it is going, and offers the way home', () => {
  const page = words(<Away sleeping={{ ...sleeping, news: 'It was minus four.' }} {...idle} />)
  expect(page).toContain('It was minus four.')
  expect(page).toContain('Your next payday is the last of it. Go home, or ask for help?')
})

it('says what help is still to come, with nothing to press', () => {
  const page = words(<Away sleeping={{ ...sleeping, inCar: false, help: 1 }} {...idle} />)
  expect(page).toBe('Your home costs half for 1 more payday. That is £220 back each time.')
})

it('is in the help for anybody, with a number for every part of the country', () => {
  const page = words(<HowToPlay onClose={() => {}} />)
  for (const part of ['If this is happening to you', 'England: Shelter', '0808 800 4444', 'Shelter Scotland, free, Monday to Friday, 9am to 5pm', 'Shelter Cymru, Monday to Friday, 9am to 4pm', '08000 495 495', 'at night and weekends', '03448 920 908', 'gov.uk/debt-advice']) expect(page).toContain(part)
})
