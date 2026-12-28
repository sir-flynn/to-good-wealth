import { expect, it } from 'vitest'
import { aboutThem } from './aboutThem'

it('tells the table what one player was told', () => {
  for (const [told, said] of [
    ['you let 3 homes', 'Bea let 3 homes'],
    ['you own 3 hotels', 'Bea owns 3 hotels'],
    ['your eldest is grown up and working', "Bea's eldest is grown up and working"],
    ['you are married to Sam, who is not discreet, and your eldest is grown up and working', 'Bea is married to Sam, who is not discreet, and their eldest is grown up and working'],
    ['you bought Starbonne, and everybody knows you can help', 'Bea bought Starbonne, and everybody knows they can help'],
    ['the Narrow Sea is shut to everybody, and you own 3 hotels', 'the Narrow Sea is shut to everybody, and Bea owns 3 hotels'],
    ['you have had insurance, and kept the number', 'Bea has had insurance, and kept the number'],
    ['This came to you because you let 3 homes. It was bigger because you had a letter about it, and left it.', 'This came to Bea because they let 3 homes. It was bigger because they had a letter about it, and left it.'],
    ['It will be first in line after your dream, and one size bigger.', "It will be first in line after Bea's dream, and one size bigger."],
    ['There was nothing in it. A second look would have saved you £40,000.', 'There was nothing in it. A second look would have saved Bea £40,000.'],
    ['There was nothing in it, and it is closed.', 'There was nothing in it, and it is closed.'],
  ]) expect(aboutThem(told, 'Bea')).toBe(said)
})
