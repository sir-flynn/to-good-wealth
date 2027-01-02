package game

import "testing"

func TestLosingAJobAgainSoonCostsHalf(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	lose := func(what string, cost, turns int, title string) {
		t.Helper()
		p.Cash = 9_000
		g.landRedundancy(p)
		equal(t, what+": cash", p.Cash, 9_000-cost)
		equal(t, what+": turns to miss", p.SkipTurns, turns)
		equal(t, what+": card", g.state.Card.Title, content().moments[title].Title)
		equal(t, what+": cost on the card", g.state.Card.Cost, cost)
	}
	paydays := func(n int) {
		for range n {
			g.innerPayday(p)
		}
	}
	lose("the first time", 2_000, 2, "redundancy")
	paydays(6)
	lose("two laps later", 1_000, 1, "redundancyAgain")
	paydays(3)
	lose("a lap after that", 1_000, 1, "redundancyAgain")
	paydays(9)
	lose("three laps later", 2_000, 2, "redundancy")
}

// A quote for somebody who has just lost their job is for the half that losing it again would cost.
func TestQuotesKnowThatLosingAJobAgainCostsHalf(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	loss := func() int { return g.price(p, content().plan("payslip-protector")).Loss }
	equal(t, "at first", loss(), 2_000)
	p.shaken = 5 // a payday before the quote is what is left of a job lost on the last lap
	equal(t, "soon after", loss(), 1_000)
	p.shaken = 2
	equal(t, "when the second lap is far enough off", loss(), 2_000)
}
