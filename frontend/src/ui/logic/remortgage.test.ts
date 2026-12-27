import { describe, expect, it } from 'vitest'
import type { Remortgage } from '../../net/protocol'
import { monthlyChange, quoteTaken, takeQuote } from './remortgage'
import { player } from './testState'

const smaller = { amount: 5000, fee: 3400, cash: 1600, monthly: 25, owed: 85_000 }
const larger = { amount: 10_000, fee: 3600, cash: 6400, monthly: 50, owed: 90_000 }
const home: Remortgage = { id: 'home', name: 'Your home', worth: 100_000, owed: 80_000, limit: 90, quotes: [smaller, larger] }
const flat: Remortgage = { ...home, id: 'h7', name: 'Flat' }

describe('remortgaging', () => {
  it('names the mortgage and what will be owed on it, and never an amount', () => {
    expect(takeQuote(home, smaller)).toEqual({ type: 'remortgage', holdingId: 'home', owed: 85_000 })
    expect(takeQuote(flat, larger)).toEqual({ type: 'remortgage', holdingId: 'h7', owed: 90_000 })
  })

  it('knows which quote was taken from what the mortgage became', () => {
    const now = (owed: number): Remortgage => ({ ...home, owed, quotes: [larger] })
    expect(quoteTaken(home, now(85_000))).toBe(smaller)
    expect(quoteTaken(home, now(90_000))).toBe(larger)
    expect(quoteTaken(home, now(80_000))).toBeUndefined()
    expect(quoteTaken(home, now(70_000))).toBeUndefined()
  })

  it('calls the extra on a home today\'s price, unless the rate is fixed', () => {
    expect(monthlyChange(player(), home, larger)).toBe('£50 more to pay each month, at today\'s rate.')
    expect(monthlyChange(player({ fixed: true }), home, larger)).toBe('£50 more to pay each month.')
    expect(monthlyChange(player(), flat, larger)).toBe('£50 less passive income each month.')
  })
})
