package game

import "testing"

// longWait makes it this many turns since a player was last offered an outing.
func longWait(p *Player, turns int) { p.sinceTreat = turns }

func TestAnOutingComesToSomebodyWhoHasWaited(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Partner = &Partner{Status: partnerSeeing} // so that they meet nobody
	p.Pos = spaceOf(g.state.Inner, kindPayday)
	longWait(p, treatEvery)
	g.landInner(p, 1_000)
	equal(t, "not yet", g.state.Card.Kind, kindPayday)
	longWait(p, treatEvery+1)
	g.landInner(p, 1_000)
	equal(t, "an outing", g.state.Card.Kind, kindSplurge)
	equal(t, "somewhere", g.state.Card.Place != nil, true)
	equal(t, "and what the payday brought", g.state.Card.Cashflow, 1_000)
	g.landInner(p, 1_000)
	equal(t, "the wait begins again", g.state.Card.Kind, kindPayday)
	longWait(p, treatEvery+1)
	g.landInner(p, -500)
	equal(t, "nobody is asked out on a day that cost them money", g.state.Card.Kind, kindPayday)
}

func TestAnOutingTakesThePlaceOfABuyerForNothing(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	p.Pos = spaceOf(g.state.Inner, kindMarket)
	seen := map[string]bool{}
	for range 200 {
		longWait(p, treatEvery+1)
		g.landInner(p, 0)
		seen[g.state.Card.Kind] = true
	}
	equal(t, "an outing", seen[kindSplurge], true)
	equal(t, "never a buyer for nothing", seen[kindMarket], false)

	for _, class := range []string{"flat", "house", "cafe"} {
		p.Holdings = append(p.Holdings, Holding{ID: class, Kind: kindProperty, Class: class, Name: class, Price: 50_000, Worth: 50_000, Qty: 1})
	}
	wanted := false
	for range 200 {
		longWait(p, treatEvery+1)
		g.landInner(p, 0)
		wanted = wanted || g.state.Card.Kind == kindMarket
	}
	equal(t, "a buyer who wants something still comes", wanted, true)
}

func TestTurnsWithoutAnOutingAreCounted(t *testing.T) {
	g := table(t, 2)
	p := current(g)
	do(t, g, p, Action{Type: "roll", Dice: 1})
	want := 1
	if g.state.Card != nil && g.state.Card.Kind == kindSplurge {
		want = 0
	}
	equal(t, "one turn", p.sinceTreat, want)
	longWait(p, 5)
	g.offerOuting(p, 0)
	equal(t, "and then none", p.sinceTreat, 0)
}
