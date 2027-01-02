import { expect, it } from 'vitest'
import { TOPICS } from './content'

const about = (title: string) => TOPICS.find((topic) => topic.title === title)!.text

it('agrees with itself about who has two turns in the last round, and what they may build in it', () => {
  expect(about('How it ends')).toContain('With two of you, whoever did not get there first has that last round alone, with two turns, and an extra payday as it begins if a payday would leave them anything.')
  expect(about('Last out of The Grind')).toContain('there are none in the last round, unless you have it alone')
  expect(about('Landmarks')).toContain('In the last round you need not wait, but you can buy only one, even if you have two turns in it.')
})
